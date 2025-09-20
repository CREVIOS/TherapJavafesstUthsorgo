package com.uthsorgo.config;

import com.uthsorgo.security.JwtAuthenticationEntryPoint;
import com.uthsorgo.security.JwtAuthenticationFilter;
import com.uthsorgo.security.SupabaseJwtAuthenticationConverter;
import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.AuthenticationProvider;
import org.springframework.security.authentication.dao.DaoAuthenticationProvider;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.util.Arrays;
import java.util.List;

/**
 * Security configuration for the Uthsorgo Healthcare Backend.
 * 
 * This configuration sets up:
 * - JWT-based authentication
 * - Role-based authorization
 * - CORS configuration
 * - Security filters
 * - Password encoding
 * 
 * @author Uthsorgo Team
 */
@Configuration
@EnableWebSecurity
@EnableMethodSecurity(prePostEnabled = true)
@RequiredArgsConstructor
public class SecurityConfig {

    private final UserDetailsService userDetailsService;
    private final JwtAuthenticationEntryPoint jwtAuthenticationEntryPoint;
    private final JwtAuthenticationFilter jwtAuthenticationFilter;
    private final SupabaseJwtAuthenticationConverter jwtAuthenticationConverter;

    /**
     * Password encoder bean using BCrypt.
     */
    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder(12);
    }

    /**
     * Authentication provider bean.
     */
    @Bean
    public AuthenticationProvider authenticationProvider() {
        DaoAuthenticationProvider authProvider = new DaoAuthenticationProvider();
        authProvider.setUserDetailsService(userDetailsService);
        authProvider.setPasswordEncoder(passwordEncoder());
        return authProvider;
    }

    /**
     * Authentication manager bean.
     */
    @Bean
    public AuthenticationManager authenticationManager(AuthenticationConfiguration config) throws Exception {
        return config.getAuthenticationManager();
    }

    /**
     * CORS configuration source.
     */
    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration configuration = new CorsConfiguration();
        configuration.setAllowedOriginPatterns(List.of("*"));
        configuration.setAllowedMethods(Arrays.asList("GET", "POST", "PUT", "DELETE", "OPTIONS", "PATCH"));
        configuration.setAllowedHeaders(List.of("*"));
        configuration.setAllowCredentials(true);
        configuration.setExposedHeaders(Arrays.asList("Authorization", "X-Total-Count"));

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", configuration);
        return source;
    }

    /**
     * Main security filter chain configuration.
     */
    @Bean
    public SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
        http
                .csrf(AbstractHttpConfigurer::disable)
                .cors(cors -> cors.configurationSource(corsConfigurationSource()))
                .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .exceptionHandling(exception -> exception.authenticationEntryPoint(jwtAuthenticationEntryPoint))
                .authorizeHttpRequests(authz -> authz
                        // Public endpoints
                        // .requestMatchers("/api/v1/auth/**").permitAll()
                        // .requestMatchers("/api/v1/public/**").permitAll()
                        // .requestMatchers("/debug/**").permitAll() // Temporary for debugging
                        // .requestMatchers("/api/v1/debug/**").permitAll() // JWT debug endpoints

                        // // Swagger/OpenAPI endpoints
                        // .requestMatchers("/swagger-ui/**").permitAll()
                        // .requestMatchers("/swagger-ui.html").permitAll()
                        // .requestMatchers("/v3/api-docs/**").permitAll()
                        // .requestMatchers("/swagger-resources/**").permitAll()
                        // .requestMatchers("/webjars/**").permitAll()

                        // // Actuator endpoints
                        // .requestMatchers("/actuator/**").permitAll()

                        // // Options requests
                        // .requestMatchers(HttpMethod.OPTIONS, "/**").permitAll()

                        // // Admin endpoints
                        // .requestMatchers("/api/v1/admin/**").hasRole("ADMIN")

                        // // Provider endpoints (read allowed for wiring)
                        // .requestMatchers(HttpMethod.GET, "/api/v1/providers/**").permitAll()
                        // .requestMatchers(HttpMethod.GET, "/providers/**").permitAll()
                        // .requestMatchers(HttpMethod.POST, "/api/v1/providers/**").permitAll()
                        // .requestMatchers(HttpMethod.PUT, "/api/v1/providers/**").permitAll()
                        // .requestMatchers(HttpMethod.DELETE, "/api/v1/providers/**").hasRole("ADMIN")

                        // // Departments (admin analytics)
                        // .requestMatchers(HttpMethod.GET, "/departments/**").hasRole("ADMIN")

                        // // Patient endpoints (temporarily allow GET for dashboard reads)
                        // .requestMatchers(HttpMethod.GET, "/api/v1/patients/**").permitAll()
                        // .requestMatchers(HttpMethod.GET, "/patients/**").permitAll()
                        // .requestMatchers(HttpMethod.POST,
                        // "/api/v1/patients/**").hasAnyRole("PATIENT", "ADMIN")
                        // .requestMatchers(HttpMethod.PUT, "/api/v1/patients/**")
                        // .hasAnyRole("PATIENT", "PROVIDER", "ADMIN")
                        // .requestMatchers(HttpMethod.DELETE, "/api/v1/patients/**").hasRole("ADMIN")

                        // Patient profile endpoints - temporarily allow for debugging
                        .requestMatchers(HttpMethod.GET,
                        "/api/v1/patient-profiles/**").permitAll()
                        .requestMatchers(HttpMethod.PUT,
                        "/api/v1/patient-profiles/**").permitAll()

                        // // Provider dashboard aggregates (read-only)
                        // .requestMatchers(HttpMethod.GET, "/api/v1/provider-dashboard/**").permitAll()

                        // // User management endpoints
                        // .requestMatchers(HttpMethod.GET, "/api/v1/users/profile").authenticated()
                        // .requestMatchers(HttpMethod.PUT, "/api/v1/users/profile").authenticated()
                        // // Allow users to access their own profile by ID (use Ant-style pattern)
                        // .requestMatchers(HttpMethod.GET, "/api/v1/users/*").authenticated()
                        // // All other user endpoints require ADMIN role
                        // .requestMatchers("/api/v1/users/**").hasRole("ADMIN")

                        // // Health and diagnostic endpoints
                        // .requestMatchers("/api/v1/health-plans/**").authenticated()
                        // .requestMatchers("/api/v1/diagnostics/**").authenticated()
                        // // Realtime STT: allow SSE stream and callback publicly (support with and
                        // // without context path)
                        // .requestMatchers(HttpMethod.GET,
                        // "/consultations/agora/stt/stream").permitAll()
                        // .requestMatchers(HttpMethod.GET,
                        // "/api/v1/consultations/agora/stt/stream").permitAll()
                        // .requestMatchers(HttpMethod.POST,
                        // "/consultations/agora/stt/callback").permitAll()
                        // .requestMatchers(HttpMethod.POST,
                        // "/api/v1/consultations/agora/stt/callback").permitAll()

                        // .requestMatchers(HttpMethod.POST,
                        // "/consultations/agora/stt/start").permitAll()
                        // .requestMatchers(HttpMethod.POST,
                        // "/consultations/agora/stt/stop").permitAll()
                        // .requestMatchers(HttpMethod.POST,
                        // "/api/v1/consultations/agora/stt/start").permitAll()
                        // .requestMatchers(HttpMethod.POST,
                        // "/api/v1/consultations/agora/stt/stop").permitAll()
                        // .requestMatchers(HttpMethod.GET, "/api/v1/appointments/**").permitAll()
                        // .requestMatchers(HttpMethod.GET, "/appointments/**").permitAll()

                        // .requestMatchers(HttpMethod.GET, "/api/v1/medications/search/**").permitAll()
                        // .requestMatchers(HttpMethod.GET, "/medications/search/**").permitAll()
                        // .requestMatchers("/api/v1/medications/**").authenticated()

                        // // Provider dashboard aggregates (read-only)
                        // .requestMatchers(HttpMethod.GET, "/api/v1/provider-dashboard/**").permitAll()
                        // .requestMatchers(HttpMethod.GET, "/provider-dashboard/**").permitAll()

                        .anyRequest().permitAll())

                .authenticationProvider(authenticationProvider())
                .addFilterBefore(jwtAuthenticationFilter, UsernamePasswordAuthenticationFilter.class);

        return http.build();
    }
}
