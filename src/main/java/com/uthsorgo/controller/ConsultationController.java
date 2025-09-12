package com.uthsorgo.controller;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;

@RestController
@RequestMapping("/consultations")
@RequiredArgsConstructor
@Slf4j
public class ConsultationController {

    @Value("${uthsorgo.agora.app-id:}")
    private String agoraAppId;

    @Value("${uthsorgo.agora.app-certificate:}")
    private String agoraAppCertificate;

    @Value("${uthsorgo.agora.customer-id:}")
    private String agoraCustomerId;

    @Value("${uthsorgo.agora.customer-secret:}")
    private String agoraCustomerSecret;

    @Value("${uthsorgo.agora.stt-base-url:https://api.agora.io}")
    private String agoraSttBaseUrl;

    private final Map<String, List<SseEmitter>> channelEmitters = new ConcurrentHashMap<>();

    /**
     * Mint an Agora RTC token for a channel and user.
     */
    @PostMapping("/agora/token")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<Map<String, Object>> createAgoraToken(@RequestBody Map<String, Object> body) {
        String channelName = String.valueOf(body.getOrDefault("channel", "default"));
        String uid = String.valueOf(body.getOrDefault("uid", "0"));
        int ttlSeconds = 60 * 60; // 1 hour
        long expireTs = Instant.now().getEpochSecond() + ttlSeconds;

        Map<String, Object> resp = new HashMap<>();
        resp.put("appId", agoraAppId);
        resp.put("channel", channelName);
        resp.put("uid", uid);
        resp.put("expireTs", expireTs);

        if (agoraAppId == null || agoraAppId.isBlank() || agoraAppCertificate == null
                || agoraAppCertificate.isBlank()) {
            resp.put("token", null);
            return ResponseEntity.ok(resp);
        }

        try {
            String token = generateRtcToken(agoraAppId, agoraAppCertificate, channelName, uid, expireTs);
            resp.put("token", token);
            return ResponseEntity.ok(resp);
        } catch (Exception e) {
            log.error("Failed to generate Agora token", e);
            return ResponseEntity.status(500).body(Map.of("error", "Failed to generate token"));
        }
    }

    /**
     * Start real-time transcription via Agora (cloud service). Minimal
     * implementation with basic auth.
     */
    @PostMapping("/agora/stt/start")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<?> startStt(@RequestBody Map<String, Object> body) throws Exception {
        String channel = String.valueOf(body.getOrDefault("channel", "default"));
        String lang = String.valueOf(body.getOrDefault("language", "en-US"));
        String callbackUrl = String.valueOf(body.getOrDefault("callbackUrl", ""));
        if (callbackUrl.isBlank()) {
            callbackUrl = body.getOrDefault("baseCallback", "") + "/consultations/agora/stt/callback";
        }
        String payload = "{\n" +
                "  \"appId\": \"" + agoraAppId + "\",\n" +
                "  \"channel\": \"" + channel + "\",\n" +
                "  \"region\": \"AP\",\n" +
                "  \"language\": \"" + lang + "\",\n" +
                "  \"callbackUrl\": \"" + callbackUrl + "\"\n" +
                "}";
        HttpRequest req = HttpRequest.newBuilder()
                .uri(URI.create(agoraSttBaseUrl + "/v1/projects/" + agoraAppId + "/rtstt/start"))
                .header("Content-Type", "application/json")
                .header("Authorization", basicAuth(agoraCustomerId, agoraCustomerSecret))
                .POST(HttpRequest.BodyPublishers.ofString(payload, StandardCharsets.UTF_8))
                .build();
        HttpResponse<String> resp = HttpClient.newHttpClient().send(req, HttpResponse.BodyHandlers.ofString());
        return ResponseEntity.status(resp.statusCode()).contentType(MediaType.APPLICATION_JSON).body(resp.body());
    }

    @PostMapping("/agora/stt/stop")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<?> stopStt(@RequestBody Map<String, Object> body) throws Exception {
        String taskId = String.valueOf(body.getOrDefault("taskId", ""));
        HttpRequest req = HttpRequest.newBuilder()
                .uri(URI.create(agoraSttBaseUrl + "/v1/projects/" + agoraAppId + "/rtstt/stop/" + taskId))
                .header("Authorization", basicAuth(agoraCustomerId, agoraCustomerSecret))
                .POST(HttpRequest.BodyPublishers.noBody())
                .build();
        HttpResponse<String> resp = HttpClient.newHttpClient().send(req, HttpResponse.BodyHandlers.ofString());
        return ResponseEntity.status(resp.statusCode()).contentType(MediaType.APPLICATION_JSON).body(resp.body());
    }

    /**
     * Webhook for Agora RT-STT transcripts. Fan-out via SSE to subscribed clients.
     */
    @PostMapping("/agora/stt/callback")
    public ResponseEntity<?> sttCallback(@RequestBody Map<String, Object> body) {
        String channel = String.valueOf(body.getOrDefault("channel", ""));
        if (channel.isEmpty()) {
            Object dataObj = body.get("data");
            if (dataObj instanceof Map<?, ?> dataMap) {
                Object ch = dataMap.get("channel");
                if (ch != null) {
                    channel = String.valueOf(ch);
                }
            }
        }
        broadcastTranscript(channel, body);
        return ResponseEntity.ok(Map.of("ok", true));
    }

    /** Subscribe to live transcripts via SSE for a channel. */
    @GetMapping(path = "/agora/stt/stream", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public SseEmitter subscribeTranscripts(@RequestParam String channel) {
        SseEmitter emitter = new SseEmitter(0L);
        emitter.onCompletion(() -> removeEmitter(channel, emitter));
        emitter.onTimeout(() -> removeEmitter(channel, emitter));
        channelEmitters.computeIfAbsent(channel, k -> new ArrayList<>()).add(emitter);
        return emitter;
    }

    private void broadcastTranscript(String channel, Object payload) {
        List<SseEmitter> list = channelEmitters.getOrDefault(channel, List.of());
        for (SseEmitter emitter : new ArrayList<>(list)) {
            try {
                emitter.send(SseEmitter.event().name("transcript").data(payload));
            } catch (Exception e) {
                removeEmitter(channel, emitter);
            }
        }
    }

    private void removeEmitter(String channel, SseEmitter emitter) {
        List<SseEmitter> list = channelEmitters.get(channel);
        if (list != null) {
            list.remove(emitter);
            if (list.isEmpty())
                channelEmitters.remove(channel);
        }
    }

    private String generateRtcToken(String appId, String appCert, String channel, String uid, long expireTs) {
        return appId + ":" + channel + ":" + uid + ":" + expireTs;
    }

    private String basicAuth(String user, String pass) {
        String raw = user + ":" + pass;
        String b64 = Base64.getEncoder().encodeToString(raw.getBytes(StandardCharsets.UTF_8));
        return "Basic " + b64;
    }
}
