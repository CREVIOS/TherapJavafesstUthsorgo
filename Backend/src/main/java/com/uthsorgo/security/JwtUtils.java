package com.uthsorgo.security;

import io.jsonwebtoken.*;
import java.nio.charset.StandardCharsets;
import java.util.Base64;
import io.jsonwebtoken.security.Keys;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.stereotype.Component;

import javax.crypto.SecretKey;
import java.util.Date;
import java.util.HashMap;
import java.util.Map;
import java.util.stream.Collectors;

/**
 * JWT utility class for token operations.
 * 
 * This class provides methods for:
 * - Generating JWT tokens
 * - Validating JWT tokens
 * - Extracting information from tokens
 * - Handling token refresh
 * 
 * @author Uthsorgo Team
 */
@Component
@Slf4j
public class JwtUtils {

    private final SupabaseJwtValidator supabaseJwtValidator;

    public JwtUtils(SupabaseJwtValidator supabaseJwtValidator) {
        this.supabaseJwtValidator = supabaseJwtValidator;
    }

    @Value("${uthsorgo.jwt.secret}")
    private String jwtSecret;

    @Value("${uthsorgo.jwt.expiration}")
    private int jwtExpirationMs;

    @Value("${uthsorgo.jwt.refresh-expiration}")
    private int jwtRefreshExpirationMs;

    @Value("${uthsorgo.supabase.jwt.secret:}")
    private String supabaseJwtSecret;

    private SecretKey getSigningKey() {
        return buildHmacKey(jwtSecret);
    }

    private SecretKey getSupabaseSigningKey() {
        return buildHmacKey(supabaseJwtSecret);
    }

    private SecretKey buildHmacKey(String secret) {
        if (secret == null)
            return null;
        String trimmed = secret.trim();
        if (trimmed.isEmpty())
            return null;
        byte[] keyBytes = null;
        try {
            // Try standard Base64
            keyBytes = java.util.Base64.getDecoder().decode(trimmed);
        } catch (IllegalArgumentException ignore) {
            try {
                // Try URL-safe Base64
                keyBytes = java.util.Base64.getUrlDecoder().decode(trimmed);
            } catch (IllegalArgumentException ignore2) {
                // Fallback to raw bytes
                keyBytes = trimmed.getBytes(java.nio.charset.StandardCharsets.UTF_8);
            }
        }
        return Keys.hmacShaKeyFor(keyBytes);
    }

    /**
     * Generate JWT token from authentication object.
     */
    public String generateJwtToken(Authentication authentication) {
        UserPrincipal userPrincipal = (UserPrincipal) authentication.getPrincipal();
        return generateJwtToken(userPrincipal);
    }

    /**
     * Generate JWT token from user principal.
     */
    public String generateJwtToken(UserPrincipal userPrincipal) {
        Map<String, Object> claims = new HashMap<>();
        claims.put("userId", userPrincipal.getId().toString());
        claims.put("email", userPrincipal.getEmail());
        claims.put("role", userPrincipal.getRole().name());
        claims.put("authorities", userPrincipal.getAuthorities().stream()
                .map(GrantedAuthority::getAuthority)
                .collect(Collectors.toList()));

        return Jwts.builder()
                .subject(userPrincipal.getUsername())
                .claims(claims)
                .issuedAt(new Date())
                .expiration(new Date(System.currentTimeMillis() + jwtExpirationMs))
                .signWith(getSigningKey())
                .compact();
    }

    /**
     * Generate refresh token.
     */
    public String generateRefreshToken(UserPrincipal userPrincipal) {
        return Jwts.builder()
                .subject(userPrincipal.getUsername())
                .claim("userId", userPrincipal.getId().toString())
                .claim("tokenType", "refresh")
                .issuedAt(new Date())
                .expiration(new Date(System.currentTimeMillis() + jwtRefreshExpirationMs))
                .signWith(getSigningKey())
                .compact();
    }

    /**
     * Extract username from JWT token.
     */
    public String getUsernameFromJwtToken(String token) {
        try {
            // Try Supabase validator first
            String email = supabaseJwtValidator.getEmailFromToken(token);
            if (email != null && !email.isEmpty()) {
                return email;
            }
        } catch (Exception e) {
            log.debug("Failed to extract username using Supabase validator, trying fallback");
        }
        
        // Fallback to local parsing
        Claims claims = parseClaimsWithEitherKey(token);
        String email = claims.get("email", String.class);
        return (email != null && !email.isEmpty()) ? email : claims.getSubject();
    }

    /**
     * Extract user ID from JWT token.
     */
    public String getUserIdFromJwtToken(String token) {
        try {
            // Try Supabase validator first
            String userId = supabaseJwtValidator.getUserIdFromToken(token);
            if (userId != null) {
                return userId;
            }
        } catch (Exception e) {
            log.debug("Failed to extract user ID using Supabase validator, trying fallback");
        }
        
        // Fallback to local parsing
        Claims claims = parseClaimsWithEitherKey(token);
        String userId = claims.get("userId", String.class);
        if (userId == null) {
            userId = claims.getSubject();
        }
        return userId;
    }

    /**
     * Extract user role from JWT token.
     * Now properly handles Supabase JWT structure where role is in user_metadata.
     */
    public String getRoleFromJwtToken(String token) {
        try {
            // Try Supabase validator first (handles user_metadata.role)
            String role = supabaseJwtValidator.getRoleFromToken(token);
            if (role != null) {
                return role;
            }
        } catch (Exception e) {
            log.debug("Failed to extract role using Supabase validator, trying fallback");
        }
        
        // Fallback to local parsing
        Claims claims = parseClaimsWithEitherKey(token);
        return claims.get("role", String.class);
    }

    /**
     * Get expiration date from JWT token.
     */
    public Date getExpirationDateFromJwtToken(String token) {
        return parseClaimsWithEitherKey(token).getExpiration();
    }

    /**
     * Validate JWT token.
     * First tries Supabase JWKS validation, then falls back to local validation.
     */
    public boolean validateJwtToken(String authToken) {
        try {
            if (log.isDebugEnabled())
                debugLogToken(authToken);
                
            // Try Supabase validator first
            if (supabaseJwtValidator.validateToken(authToken)) {
                return true;
            }
            
            // Fallback to local validation
            parseClaimsWithEitherKey(authToken);
            return true;
        } catch (MalformedJwtException e) {
            log.error("Invalid JWT token: {}", e.getMessage());
        } catch (ExpiredJwtException e) {
            log.error("JWT token is expired: {}", e.getMessage());
        } catch (UnsupportedJwtException e) {
            log.error("JWT token is unsupported: {}", e.getMessage());
        } catch (IllegalArgumentException e) {
            log.error("JWT claims string is empty: {}", e.getMessage());
        } catch (Exception e) {
            log.error("JWT token validation error: {}", e.getMessage());
        }
        return false;
    }

    /**
     * Check if token is expired.
     */
    public boolean isTokenExpired(String token) {
        try {
            Date expiration = getExpirationDateFromJwtToken(token);
            return expiration.before(new Date());
        } catch (Exception e) {
            return true;
        }
    }

    /**
     * Check if token can be refreshed (not expired beyond refresh threshold).
     */
    public boolean canTokenBeRefreshed(String token) {
        try {
            Date expiration = getExpirationDateFromJwtToken(token);
            Date refreshThreshold = new Date(System.currentTimeMillis() - (jwtRefreshExpirationMs / 2));
            return expiration.after(refreshThreshold);
        } catch (Exception e) {
            return false;
        }
    }

    /**
     * Extract all claims from JWT token.
     */
    public Claims getAllClaimsFromToken(String token) {
        return parseClaimsWithEitherKey(token);
    }

    private Claims parseClaimsWithEitherKey(String token) {
        try {
            return Jwts.parser()
                    .verifyWith(getSigningKey())
                    .build()
                    .parseSignedClaims(token)
                    .getPayload();
        } catch (Exception primaryEx) {
            SecretKey supa = getSupabaseSigningKey();
            if (supa == null)
                throw primaryEx;
            return Jwts.parser()
                    .verifyWith(supa)
                    .build()
                    .parseSignedClaims(token)
                    .getPayload();
        }
    }

    @SuppressWarnings("unchecked")
    private void debugLogToken(String token) {
        try {
            String[] parts = token.split("\\.");
            if (parts.length < 2)
                return;
            String headerJson = new String(Base64.getUrlDecoder().decode(parts[0]), StandardCharsets.UTF_8);
            String payloadJson = new String(Base64.getUrlDecoder().decode(parts[1]), StandardCharsets.UTF_8);
            log.debug("JWT header: {}", headerJson);
            log.debug("JWT payload: {}", payloadJson);
        } catch (Exception ignore) {
        }
    }
}
