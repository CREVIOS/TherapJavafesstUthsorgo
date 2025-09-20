package com.uthsorgo.security;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;

/**
 * JWT Authentication Filter.
 * 
 * This filter intercepts HTTP requests to extract and validate JWT tokens.
 * If a valid token is found, it sets the authentication in the security
 * context.
 * 
 * @author Uthsorgo Team
 */
@Component
@RequiredArgsConstructor
@Slf4j
public class JwtAuthenticationFilter extends OncePerRequestFilter {

    private final JwtUtils jwtUtils;
    private final UserDetailsService userDetailsService;

    @Override
    protected void doFilterInternal(HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain) throws ServletException, IOException {

        try {
            String jwt = parseJwt(request);

            if (jwt != null && jwtUtils.validateJwtToken(jwt)) {
                String usernameOrEmail = jwtUtils.getUsernameFromJwtToken(jwt);

                UserDetails userDetails;
                try {
                    userDetails = userDetailsService.loadUserByUsername(usernameOrEmail);
                } catch (Exception ex) {
                    // Fallback: try by UUID from token
                    String userId = jwtUtils.getUserIdFromJwtToken(jwt);
                    java.util.UUID uuid = null;
                    try {
                        uuid = java.util.UUID.fromString(userId);
                    } catch (Exception ignore) {
                        log.debug("Failed to parse UUID from token: {}", userId);
                    }
                    if (uuid == null)
                        throw ex;

                    try {
                        if (userDetailsService instanceof com.uthsorgo.user.service.UserDetailsServiceImpl uds) {
                            userDetails = uds.loadUserById(uuid);
                        } else {
                            throw ex;
                        }
                    } catch (Exception e) {
                        // Log the real cause of the exception for debugging
                        log.error("Error loading user by ID {}: {}", uuid, e.getMessage());
                        Throwable rootCause = getRootCause(e);
                        if (rootCause != null) {
                            log.error("Root cause: {} - {}", rootCause.getClass().getName(), rootCause.getMessage());
                        }
                        throw e;
                    }
                }

                if (userDetails != null) {
                    UsernamePasswordAuthenticationToken authentication = new UsernamePasswordAuthenticationToken(
                            userDetails,
                            null,
                            userDetails.getAuthorities());

                    authentication.setDetails(new WebAuthenticationDetailsSource().buildDetails(request));
                    SecurityContextHolder.getContext().setAuthentication(authentication);

                    log.debug("Set authentication for user: {}", userDetails.getUsername());
                }
            }
        } catch (Exception e) {
            log.error("Cannot set user authentication: {}", e.getMessage());
        }

        filterChain.doFilter(request, response);
    }

    /**
     * Helper method to get the root cause of an exception
     */
    private Throwable getRootCause(Throwable throwable) {
        if (throwable == null) {
            return null;
        }
        Throwable cause = throwable.getCause();
        if (cause == null) {
            return throwable;
        }
        return getRootCause(cause);
    }

    /**
     * Extract JWT token from the Authorization header.
     */
    private String parseJwt(HttpServletRequest request) {
        String headerAuth = request.getHeader("Authorization");

        if (StringUtils.hasText(headerAuth) && headerAuth.startsWith("Bearer ")) {
            return headerAuth.substring(7);
        }

        return null;
    }

    /**
     * Skip filter for certain paths.
     */
    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        String path = request.getRequestURI();

        // Skip JWT filter for public endpoints
        boolean isPublic = path.startsWith("/api/v1/auth/") ||
                path.startsWith("/api/v1/public/") ||
                // Allow read-only dashboard endpoints while wiring - but only for GET
                // operations
                (path.startsWith("/api/v1/patients/") && request.getMethod().equals("GET")) ||
                (path.startsWith("/patients/") && request.getMethod().equals("GET")) ||
                // Patient profile endpoints - temporarily allow for debugging
                (path.startsWith("/api/v1/patient-profiles/") && request.getMethod().equals("GET")) ||
                (path.startsWith("/patient-profiles/") && request.getMethod().equals("GET")) ||
                // Appointments: allow GETs to be public, but require auth for POST/modify
                (path.startsWith("/api/v1/appointments") && request.getMethod().equals("GET")) ||
                (path.startsWith("/appointments") && request.getMethod().equals("GET")) ||
                path.startsWith("/api/v1/provider-dashboard/") ||
                (path.startsWith("/provider-dashboard/") && request.getMethod().equals("GET")) ||
                path.startsWith("/swagger-ui/") ||
                path.startsWith("/v3/api-docs/") ||
                path.startsWith("/actuator/") ||
                path.equals("/swagger-ui.html") ||
                "OPTIONS".equalsIgnoreCase(request.getMethod());

        return isPublic;
    }
}
