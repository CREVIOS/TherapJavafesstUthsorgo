package com.uthsorgo.security;

import lombok.extern.slf4j.Slf4j;
import org.springframework.core.convert.converter.Converter;
import org.springframework.security.authentication.AbstractAuthenticationToken;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.stereotype.Component;

import java.util.Collection;
import java.util.Collections;
import java.util.Map;

/**
 * Custom JWT authentication converter for Supabase JWTs.
 * 
 * This converter:
 * - Extracts user roles from Supabase JWT user_metadata structure
 * - Maps roles to Spring Security authorities with ROLE_ prefix
 * - Handles the specific structure of Supabase JWT tokens
 * 
 * @author Uthsorgo Team
 */
@Component
@Slf4j
public class SupabaseJwtAuthenticationConverter implements Converter<Jwt, AbstractAuthenticationToken> {

    @Override
    public AbstractAuthenticationToken convert(Jwt jwt) {
        Collection<GrantedAuthority> authorities = extractAuthorities(jwt);
        String principalName = jwt.getSubject(); // Use subject (user ID) as principal
        
        return new JwtAuthenticationToken(jwt, authorities, principalName);
    }

    /**
     * Extracts authorities from Supabase JWT token.
     * Looks for role in user_metadata and converts to Spring Security authorities.
     */
    private Collection<GrantedAuthority> extractAuthorities(Jwt jwt) {
        try {
            String role = extractRoleFromJwt(jwt);
            if (role != null && !role.isEmpty()) {
                String authority = "ROLE_" + role.toUpperCase();
                log.debug("Extracted authority: {} from JWT for user: {}", authority, jwt.getSubject());
                return Collections.singletonList(new SimpleGrantedAuthority(authority));
            }
        } catch (Exception e) {
            log.error("Failed to extract authorities from JWT: {}", e.getMessage());
        }
        
        log.warn("No valid role found in JWT for user: {}", jwt.getSubject());
        return Collections.emptyList();
    }

    /**
     * Extracts role from Supabase JWT structure.
     * Supabase stores user role in user_metadata.role claim.
     */
    private String extractRoleFromJwt(Jwt jwt) {
        // First try user_metadata.role (Supabase structure)
        Object userMetadata = jwt.getClaim("user_metadata");
        if (userMetadata instanceof Map) {
            @SuppressWarnings("unchecked")
            Map<String, Object> metadata = (Map<String, Object>) userMetadata;
            Object role = metadata.get("role");
            if (role instanceof String) {
                return (String) role;
            }
        }
        
        // Fallback to direct role claim
        return jwt.getClaimAsString("role");
    }
}