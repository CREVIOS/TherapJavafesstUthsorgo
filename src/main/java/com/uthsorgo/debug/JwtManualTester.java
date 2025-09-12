package com.uthsorgo.debug;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.util.Base64;

@Component
@Slf4j
public class JwtManualTester {

    @Value("${uthsorgo.supabase.jwt.secret}")
    private String configuredSecret;
    
    public void testJwtValidation() {
        String token = "eyJhbGciOiJIUzI1NiIsImtpZCI6IldLVURMdHhEZ2VGUzdlS2giLCJ0eXAiOiJKV1QifQ.eyJpc3MiOiJodHRwczovL2hmZWJ3em5xbXlrdGtwem11Zm5uLnN1cGFiYXNlLmNvL2F1dGgvdjEiLCJzdWIiOiJlNTc2YjdkNi1mZjEyLTQ2NzctYTgwMS0wY2MxMjM3ZjQzZmYiLCJhdWQiOiJhdXRoZW50aWNhdGVkIiwiZXhwIjoxNzU3NTkxOTM2LCJpYXQiOjE3NTc1ODgzMzYsImVtYWlsIjoiYXNpZnNhZGVrNTA5QGdtYWlsLmNvbSIsInBob25lIjoiIiwiYXBwX21ldGFkYXRhIjp7InByb3ZpZGVyIjoiZW1haWwiLCJwcm92aWRlcnMiOlsiZW1haWwiXX0sInVzZXJfbWV0YWRhdGEiOnsiZW1haWwiOiJhc2lmc2FkZWs1MDlAZ21haWwuY29tIiwiZW1haWxfdmVyaWZpZWQiOnRydWUsIm5hbWUiOiJTYWRlayIsInBob25lIjoiMTIzNDUiLCJwaG9uZV92ZXJpZmllZCI6ZmFsc2UsInJvbGUiOiJBRE1JTiIsInN1YiI6ImU1NzZiN2Q2LWZmMTItNDY3Ny1hODAxLTBjYzEyMzdmNDNmZiJ9LCJyb2xlIjoiYXV0aGVudGljYXRlZCIsImFhbCI6ImFhbDEiLCJhbXIiOlt7Im1ldGhvZCI6InBhc3N3b3JkIiwidGltZXN0YW1wIjoxNzU3NTg0NDAwfV0sInNlc3Npb25faWQiOiI3MGJmMzdlNy1mODI4LTQwYjUtYTc4NS00ZDU1OTllM2NiZGIiLCJpc19hbm9ueW1vdXMiOmZhbHNlfQ.8_RSVpgD0fOHzTUKWVYHOhLRwLBk1axeGZPpG3NlS8o";
        
        log.info("=== JWT Manual Testing ===");
        log.info("Token: {}...", token.substring(0, 50));
        String secret = configuredSecret != null ? configuredSecret.trim() : "";
        log.info("JWT Secret length: {}", secret.length());
        
        // Test different secret formats
        testSecretFormat1(token, secret);
        testSecretFormat2(token, secret);
        testSecretFormat3(token, secret);
        testSecretFormat4(token, secret);
    }
    
    private void testSecretFormat1(String token, String secret) {
        try {
            log.info("Testing Format 1: Base64 decode");
            byte[] keyBytes = Base64.getDecoder().decode(secret);
            SecretKey key = Keys.hmacShaKeyFor(keyBytes);
            log.info("Key bytes length: {}", keyBytes.length);
            
            Claims claims = Jwts.parser()
                    .verifyWith(key)
                    .build()
                    .parseSignedClaims(token)
                    .getPayload();
            
            log.info("SUCCESS Format 1: email={}, role={}", 
                    claims.get("email"), 
                    ((java.util.Map<?,?>)claims.get("user_metadata")).get("role"));
        } catch (Exception e) {
            log.info("FAILED Format 1: {}", e.getMessage());
        }
    }
    
    private void testSecretFormat2(String token, String secret) {
        try {
            log.info("Testing Format 2: URL-safe Base64 decode");
            byte[] keyBytes = Base64.getUrlDecoder().decode(secret);
            SecretKey key = Keys.hmacShaKeyFor(keyBytes);
            log.info("Key bytes length: {}", keyBytes.length);
            
            Claims claims = Jwts.parser()
                    .verifyWith(key)
                    .build()
                    .parseSignedClaims(token)
                    .getPayload();
            
            log.info("SUCCESS Format 2: email={}, role={}", 
                    claims.get("email"), 
                    ((java.util.Map<?,?>)claims.get("user_metadata")).get("role"));
        } catch (Exception e) {
            log.info("FAILED Format 2: {}", e.getMessage());
        }
    }
    
    private void testSecretFormat3(String token, String secret) {
        try {
            log.info("Testing Format 3: Raw UTF-8 bytes");
            SecretKey key = Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8));
            
            Claims claims = Jwts.parser()
                    .verifyWith(key)
                    .build()
                    .parseSignedClaims(token)
                    .getPayload();
            
            log.info("SUCCESS Format 3: email={}, role={}", 
                    claims.get("email"), 
                    ((java.util.Map<?,?>)claims.get("user_metadata")).get("role"));
        } catch (Exception e) {
            log.info("FAILED Format 3: {}", e.getMessage());
        }
    }
    
    private void testSecretFormat4(String token, String secret) {
        try {
            log.info("Testing Format 4: Without issuer validation");
            byte[] keyBytes = Base64.getDecoder().decode(secret);
            SecretKey key = Keys.hmacShaKeyFor(keyBytes);
            
            Claims claims = Jwts.parser()
                    .verifyWith(key)
                    .build()
                    .parseSignedClaims(token)
                    .getPayload();
            
            log.info("SUCCESS Format 4: email={}, role={}, iss={}", 
                    claims.get("email"), 
                    ((java.util.Map<?,?>)claims.get("user_metadata")).get("role"),
                    claims.getIssuer());
        } catch (Exception e) {
            log.info("FAILED Format 4: {}", e.getMessage());
        }
    }
}