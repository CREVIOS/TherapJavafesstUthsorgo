package com.uthsorgo.debug;

import com.uthsorgo.security.SupabaseJwtValidator;
import com.uthsorgo.security.JwtUtils;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.util.Base64;
import java.util.HashMap;
import java.util.Map;

/**
 * Debug controller to test JWT validation with different secrets.
 * REMOVE THIS IN PRODUCTION!
 */
@RestController
@RequestMapping("/api/v1/debug/jwt")
@RequiredArgsConstructor
@Slf4j
public class JwtDebugController {

    private final SupabaseJwtValidator supabaseJwtValidator;
    private final JwtUtils jwtUtils;
    private final JwtManualTester jwtManualTester;
    
    @Value("${uthsorgo.supabase.jwt.secret}")
    private String configuredSecret;

    /**
     * Debug endpoint to test JWT validation.
     */
    @PostMapping("/test")
    public ResponseEntity<Map<String, Object>> testJwt(@RequestBody Map<String, String> request) {
        String token = request.get("token");
        String testSecret = request.get("secret"); // Optional: test with different secret
        
        Map<String, Object> result = new HashMap<>();
        result.put("token", token != null ? token.substring(0, Math.min(50, token.length())) + "..." : "null");
        
        if (token == null || token.isEmpty()) {
            result.put("error", "Token is required");
            return ResponseEntity.badRequest().body(result);
        }
        
        try {
            // Test with current configuration
            boolean isValid = supabaseJwtValidator.validateToken(token);
            result.put("validWithCurrentConfig", isValid);
            
            if (isValid) {
                String userId = supabaseJwtValidator.getUserIdFromToken(token);
                String email = supabaseJwtValidator.getEmailFromToken(token);
                String role = supabaseJwtValidator.getRoleFromToken(token);
                
                result.put("userId", userId);
                result.put("email", email);
                result.put("role", role);
            }
            
            // Test with custom secret if provided
            if (testSecret != null && !testSecret.isEmpty()) {
                boolean customValid = testWithSecret(token, testSecret);
                result.put("validWithCustomSecret", customValid);
                
                if (customValid) {
                    Claims claims = parseWithSecret(token, testSecret);
                    result.put("customSecretClaims", Map.of(
                        "sub", claims.getSubject(),
                        "email", claims.get("email", String.class),
                        "user_metadata", claims.get("user_metadata")
                    ));
                }
            }
            
            // Test with JwtUtils
            boolean jwtUtilsValid = jwtUtils.validateJwtToken(token);
            result.put("validWithJwtUtils", jwtUtilsValid);
            
            result.put("configuredSecretLength", configuredSecret.length());
            result.put("configuredSecretPrefix", configuredSecret.substring(0, Math.min(10, configuredSecret.length())) + "...");
            
        } catch (Exception e) {
            result.put("error", e.getMessage());
            log.error("JWT test failed", e);
        }
        
        return ResponseEntity.ok(result);
    }
    
    /**
     * Manual test endpoint.
     */
    @GetMapping("/manual-test")
    public ResponseEntity<String> manualTest() {
        jwtManualTester.testJwtValidation();
        return ResponseEntity.ok("Manual test completed. Check logs for results.");
    }
    
    private boolean testWithSecret(String token, String secret) {
        try {
            parseWithSecret(token, secret);
            return true;
        } catch (Exception e) {
            return false;
        }
    }
    
    private Claims parseWithSecret(String token, String secret) {
        try {
            // Try Base64 decode first
            byte[] keyBytes = Base64.getDecoder().decode(secret);
            SecretKey key = Keys.hmacShaKeyFor(keyBytes);
            return Jwts.parser().verifyWith(key).build().parseSignedClaims(token).getPayload();
        } catch (Exception e1) {
            try {
                // Try URL-safe Base64
                byte[] keyBytes = Base64.getUrlDecoder().decode(secret);
                SecretKey key = Keys.hmacShaKeyFor(keyBytes);
                return Jwts.parser().verifyWith(key).build().parseSignedClaims(token).getPayload();
            } catch (Exception e2) {
                // Try raw string
                SecretKey key = Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8));
                return Jwts.parser().verifyWith(key).build().parseSignedClaims(token).getPayload();
            }
        }
    }
}