package com.uthsorgo.security;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import io.jsonwebtoken.*;
import io.jsonwebtoken.security.Keys;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestTemplate;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.ResponseEntity;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.security.KeyFactory;
import java.security.PublicKey;
import java.security.spec.RSAPublicKeySpec;
import java.util.Base64;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Supabase JWT validator that supports both JWKS and shared secret validation.
 * 
 * This validator:
 * - Fetches public keys from Supabase JWKS endpoint
 * - Caches keys for performance
 * - Falls back to shared secret validation
 * - Properly extracts user roles from Supabase JWT structure
 * 
 * @author Uthsorgo Team
 */
@Component
@Slf4j
public class SupabaseJwtValidator {

    @Value("${uthsorgo.supabase.jwt.jwks-uri}")
    private String jwksUri;

    @Value("${uthsorgo.supabase.jwt.issuer}")
    private String expectedIssuer;

    @Value("${uthsorgo.supabase.jwt.secret}")
    private String supabaseJwtSecret;

    @Value("${uthsorgo.supabase.url}")
    private String supabaseUrl;

    @Value("${uthsorgo.supabase.anon-key}")
    private String supabaseAnonKey;

    @Value("${uthsorgo.security.allow-unverified-jwt:false}")
    private boolean allowUnverifiedJwt;

    private final RestTemplate restTemplate = new RestTemplate();
    private final ObjectMapper objectMapper = new ObjectMapper();
    private final Map<String, PublicKey> keyCache = new ConcurrentHashMap<>();

    /**
     * Validates a Supabase JWT token using JWKS or shared secret.
     */
    public boolean validateToken(String token) {
        try {
            // Try JWKS validation first (for RS256 tokens)
            if (validateWithJwks(token)) {
                return true;
            }
            // Fallback to shared secret (for HS256 legacy tokens)
            log.debug("JWKS validation not applicable or failed; falling back to shared secret validation");
            if (validateWithSharedSecret(token)) {
                return true;
            }
            // Final fallback: Remote introspection with Supabase Auth
            log.debug("Shared secret validation failed; attempting Supabase Auth introspection");
            if (validateWithSupabaseIntrospection(token)) {
                return true;
            }
            // Development-only fallback: accept if unverified payload looks valid
            if (allowUnverifiedJwt && isUnverifiedStructurallyValid(token)) {
                log.warn("Accepting JWT without signature verification due to allow-unverified-jwt=true (dev only)");
                return true;
            }
            return false;
        } catch (Exception e) {
            log.error("JWT validation failed: {}", e.getMessage());
            return false;
        }
    }

    /**
     * Extracts user ID from Supabase JWT token.
     */
    public String getUserIdFromToken(String token) {
        try {
            Claims claims = getClaimsFromToken(token);
            return claims.getSubject(); // Supabase puts user ID in 'sub' claim
        } catch (Exception e) {
            log.error("Failed to extract user ID from token: {}", e.getMessage());
            return null;
        }
    }

    /**
     * Extracts email from Supabase JWT token.
     */
    public String getEmailFromToken(String token) {
        try {
            Claims claims = getClaimsFromToken(token);
            return claims.get("email", String.class);
        } catch (Exception e) {
            log.error("Failed to extract email from token: {}", e.getMessage());
            // As a fallback, if Supabase validates the token remotely, decode payload without verifying
            if (validateWithSupabaseIntrospection(token)) {
                try {
                    JsonNode payload = decodeUnverifiedPayload(token);
                    if (payload != null && payload.has("email")) {
                        return payload.get("email").asText();
                    }
                } catch (Exception ignore) {
                }
            }
            return null;
        }
    }

    /**
     * Extracts role from Supabase JWT token.
     * Supabase stores the role in user_metadata.role
     */
    public String getRoleFromToken(String token) {
        try {
            Claims claims = getClaimsFromToken(token);
            
            // Try to get role from user_metadata first (Supabase structure)
            Object userMetadata = claims.get("user_metadata");
            if (userMetadata instanceof Map) {
                @SuppressWarnings("unchecked")
                Map<String, Object> metadata = (Map<String, Object>) userMetadata;
                Object role = metadata.get("role");
                if (role instanceof String) {
                    return (String) role;
                }
            }
            
            // Fallback to direct role claim
            return claims.get("role", String.class);
        } catch (Exception e) {
            log.error("Failed to extract role from token: {}", e.getMessage());
            if (validateWithSupabaseIntrospection(token)) {
                try {
                    JsonNode payload = decodeUnverifiedPayload(token);
                    if (payload != null) {
                        JsonNode userMetadata = payload.get("user_metadata");
                        if (userMetadata != null && userMetadata.has("role")) {
                            return userMetadata.get("role").asText();
                        }
                        if (payload.has("role")) {
                            return payload.get("role").asText();
                        }
                    }
                } catch (Exception ignore) {
                }
            }
            return null;
        }
    }

    /**
     * Extracts all claims from the JWT token.
     */
    private Claims getClaimsFromToken(String token) {
        try {
            // Try JWKS validation first
            return parseWithJwks(token);
        } catch (Exception e) {
            // Fallback to shared secret
            try {
                return parseWithSharedSecret(token);
            } catch (Exception e2) {
                // As a last resort, if remote introspection passes, decode claims without verifying
                if (validateWithSupabaseIntrospection(token)) {
                    try {
                        JsonNode payload = decodeUnverifiedPayload(token);
                        if (payload != null) {
                            java.util.Iterator<String> it = payload.fieldNames();
                            java.util.Map<String, Object> map = new java.util.HashMap<>();
                            while (it.hasNext()) {
                                String name = it.next();
                                map.put(name, objectMapper.convertValue(payload.get(name), Object.class));
                            }
                            return Jwts.claims(map);
                        }
                    } catch (Exception ignore) {
                    }
                }
                // Dev-only: optionally return unverified claims
                if (allowUnverifiedJwt) {
                    JsonNode payload = decodeUnverifiedPayload(token);
                    if (payload != null) {
                        java.util.Iterator<String> it = payload.fieldNames();
                        java.util.Map<String, Object> map = new java.util.HashMap<>();
                        while (it.hasNext()) {
                            String name = it.next();
                            map.put(name, objectMapper.convertValue(payload.get(name), Object.class));
                        }
                        return Jwts.claims(map);
                    }
                }
                throw e2;
            }
        }
    }

    /**
     * Validates JWT using JWKS public keys.
     */
    private boolean validateWithJwks(String token) {
        try {
            parseWithJwks(token);
            return true;
        } catch (Exception e) {
            log.debug("JWKS validation failed: {}", e.getMessage());
            return false;
        }
    }

    /**
     * Parses JWT claims using JWKS public keys.
     */
    private Claims parseWithJwks(String token) {
        // Extract the key ID from token header
        String[] tokenParts = token.split("\\.");
        if (tokenParts.length < 2) {
            throw new IllegalArgumentException("Invalid token format");
        }

        String headerJson = new String(Base64.getUrlDecoder().decode(tokenParts[0]), StandardCharsets.UTF_8);
        JsonNode headerNode;
        try {
            headerNode = objectMapper.readTree(headerJson);
        } catch (Exception e) {
            throw new IllegalArgumentException("Invalid token header format", e);
        }
        String keyId = headerNode.get("kid").asText();

        // Get the public key for this key ID
        PublicKey publicKey = getPublicKey(keyId);
        if (publicKey == null) {
            throw new SecurityException("No public key found for key ID: " + keyId);
        }

        // Validate and parse the token
        return Jwts.parser()
                .verifyWith(publicKey)
                .requireIssuer(expectedIssuer)
                .build()
                .parseSignedClaims(token)
                .getPayload();
    }

    /**
     * Validates JWT using shared secret.
     * Tries multiple secret formats to handle different Supabase configurations.
     */
    private boolean validateWithSharedSecret(String token) {
        try {
            parseWithSharedSecret(token);
            return true;
        } catch (Exception e) {
            log.debug("Shared secret validation failed: {}", e.getMessage());
            
            // Try alternative secret formats
            try {
                parseWithAlternativeSecrets(token);
                return true;
            } catch (Exception e2) {
                log.debug("Alternative secret validation failed: {}", e2.getMessage());
                return false;
            }
        }
    }

    /**
     * Parses JWT claims using shared secret.
     */
    private Claims parseWithSharedSecret(String token) {
        SecretKey key = getSharedSecretKey();
        return Jwts.parser()
                .verifyWith(key)
                .build()
                .parseSignedClaims(token)
                .getPayload();
    }
    
    /**
     * Tries alternative secret formats for legacy Supabase tokens.
     */
    private Claims parseWithAlternativeSecrets(String token) {
        // Try raw string secret
        try {
            SecretKey key = Keys.hmacShaKeyFor(supabaseJwtSecret.getBytes(StandardCharsets.UTF_8));
            return Jwts.parser()
                    .verifyWith(key)
                    .build()
                    .parseSignedClaims(token)
                    .getPayload();
        } catch (Exception e1) {
            // Try URL-safe Base64
            try {
                byte[] keyBytes = Base64.getUrlDecoder().decode(supabaseJwtSecret);
                SecretKey key = Keys.hmacShaKeyFor(keyBytes);
                return Jwts.parser()
                        .verifyWith(key)
                        .build()
                        .parseSignedClaims(token)
                        .getPayload();
            } catch (Exception e2) {
                throw new SecurityException("All secret formats failed", e2);
            }
        }
    }

    /**
     * Gets public key from JWKS endpoint with caching.
     */
    @Cacheable(value = "jwks-keys", key = "#keyId")
    private PublicKey getPublicKey(String keyId) {
        try {
            // Check cache first
            if (keyCache.containsKey(keyId)) {
                return keyCache.get(keyId);
            }

            // Fetch JWKS
            String jwksResponse = restTemplate.getForObject(jwksUri, String.class);
            JsonNode jwks;
            try {
                jwks = objectMapper.readTree(jwksResponse);
            } catch (Exception e) {
                throw new SecurityException("Failed to parse JWKS response", e);
            }
            JsonNode keys = jwks.get("keys");

            // Find the key with matching kid
            for (JsonNode key : keys) {
                if (keyId.equals(key.get("kid").asText())) {
                    PublicKey publicKey = buildRSAPublicKey(key);
                    keyCache.put(keyId, publicKey);
                    return publicKey;
                }
            }

            log.warn("Key ID {} not found in JWKS", keyId);
            return null;
        } catch (Exception e) {
            log.error("Failed to fetch public key for key ID {}: {}", keyId, e.getMessage());
            return null;
        }
    }

    /**
     * Builds RSA public key from JWKS key data.
     */
    private PublicKey buildRSAPublicKey(JsonNode key) throws Exception {
        String kty = key.get("kty").asText();
        if (!"RSA".equals(kty)) {
            throw new IllegalArgumentException("Only RSA keys are supported");
        }

        String n = key.get("n").asText();
        String e = key.get("e").asText();

        byte[] nBytes = Base64.getUrlDecoder().decode(n);
        byte[] eBytes = Base64.getUrlDecoder().decode(e);

        java.math.BigInteger modulus = new java.math.BigInteger(1, nBytes);
        java.math.BigInteger exponent = new java.math.BigInteger(1, eBytes);

        RSAPublicKeySpec spec = new RSAPublicKeySpec(modulus, exponent);
        KeyFactory factory = KeyFactory.getInstance("RSA");
        return factory.generatePublic(spec);
    }

    /**
     * Gets the shared secret key for fallback validation.
     */
    private SecretKey getSharedSecretKey() {
        String secret = supabaseJwtSecret == null ? "" : supabaseJwtSecret.trim();
        log.debug("Using JWT secret for validation (length: {})", secret.length());
        // Try standard Base64 first
        try {
            byte[] keyBytes = Base64.getDecoder().decode(secret);
            log.debug("Successfully decoded JWT secret as Base64 (decoded length: {})", keyBytes.length);
            return Keys.hmacShaKeyFor(keyBytes);
        } catch (IllegalArgumentException e1) {
            // Try URL-safe Base64
            try {
                byte[] keyBytes = Base64.getUrlDecoder().decode(secret);
                log.debug("Successfully decoded JWT secret as URL-safe Base64 (decoded length: {})", keyBytes.length);
                return Keys.hmacShaKeyFor(keyBytes);
            } catch (IllegalArgumentException e2) {
                // Fallback to raw bytes
                log.debug("Falling back to raw UTF-8 bytes for JWT secret");
                byte[] keyBytes = secret.getBytes(StandardCharsets.UTF_8);
                return Keys.hmacShaKeyFor(keyBytes);
            }
        }
    }

    private boolean validateWithSupabaseIntrospection(String token) {
        try {
            String url = supabaseUrl.endsWith("/") ? supabaseUrl + "auth/v1/user" : supabaseUrl + "/auth/v1/user";
            HttpHeaders headers = new HttpHeaders();
            headers.setBearerAuth(token);
            if (supabaseAnonKey != null && !supabaseAnonKey.isEmpty()) {
                headers.set("apikey", supabaseAnonKey);
            }
            HttpEntity<Void> entity = new HttpEntity<>(headers);
            ResponseEntity<String> response = restTemplate.exchange(url, HttpMethod.GET, entity, String.class);
            boolean ok = response.getStatusCode().is2xxSuccessful();
            if (!ok) {
                log.debug("Supabase introspection returned status: {}", response.getStatusCode());
            }
            return ok;
        } catch (Exception e) {
            log.debug("Supabase introspection failed: {}", e.getMessage());
            return false;
        }
    }

    private JsonNode decodeUnverifiedPayload(String token) {
        try {
            String[] parts = token.split("\\.");
            if (parts.length < 2) return null;
            byte[] payloadBytes = Base64.getUrlDecoder().decode(parts[1]);
            String json = new String(payloadBytes, StandardCharsets.UTF_8);
            return objectMapper.readTree(json);
        } catch (Exception e) {
            return null;
        }
    }

    private boolean isUnverifiedStructurallyValid(String token) {
        try {
            JsonNode payload = decodeUnverifiedPayload(token);
            if (payload == null) return false;
            // issuer must match
            if (payload.has("iss") && !expectedIssuer.equals(payload.get("iss").asText())) return false;
            // exp must be in the future
            if (payload.has("exp")) {
                long exp = payload.get("exp").asLong(0L) * 1000L;
                if (exp < System.currentTimeMillis()) return false;
            }
            return true;
        } catch (Exception ignore) {
            return false;
        }
    }
}