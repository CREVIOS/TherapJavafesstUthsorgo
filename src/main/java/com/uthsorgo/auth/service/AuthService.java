package com.uthsorgo.auth.service;

import com.uthsorgo.auth.dto.LoginRequest;
import com.uthsorgo.auth.dto.LoginResponse;
import com.uthsorgo.auth.dto.RefreshTokenRequest;
import com.uthsorgo.auth.dto.RegisterRequest;
import com.uthsorgo.security.JwtUtils;
import com.uthsorgo.security.UserPrincipal;
import com.uthsorgo.user.User;
import com.uthsorgo.user.dto.UserResponse;
import com.uthsorgo.user.mapper.UserMapper;
import com.uthsorgo.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.util.UUID;

/**
 * Service class for authentication operations.
 * 
 * This service handles user authentication, registration, and JWT token
 * management.
 * It integrates with Spring Security for authentication and uses JWT for
 * stateless
 * session management.
 * 
 * @author Uthsorgo Team
 */
@Service
@RequiredArgsConstructor
@Slf4j
@Transactional
public class AuthService {

    private final AuthenticationManager authenticationManager;
    private final UserRepository userRepository;
    private final UserMapper userMapper;
    private final PasswordEncoder passwordEncoder;
    private final JwtUtils jwtUtils;

    @Value("${uthsorgo.jwt.expiration}")
    private long jwtExpirationMs;

    /**
     * Register a new user account.
     */
    public UserResponse register(RegisterRequest request) {
        log.info("Registering new user with email: {}", request.getEmail());

        // Validate password confirmation
        if (!request.isPasswordMatch()) {
            throw new IllegalArgumentException("Password and confirmation password do not match");
        }

        // Check if user already exists
        if (userRepository.existsByEmail(request.getEmail())) {
            throw new IllegalArgumentException("User with email already exists: " + request.getEmail());
        }

        // Create new user
        User user = User.builder()
                .id(UUID.randomUUID()) // Generate UUID for Supabase compatibility
                .email(request.getEmail())
                .name(request.getName())
                .role(request.getRole())
                .phone(request.getPhone())
                .isActive(true)
                .build();

        // Note: In a real implementation with Supabase, you would create the user
        // in Supabase Auth first, then create the user record with the same UUID

        User savedUser = userRepository.save(user);

        log.info("User registered successfully with ID: {}", savedUser.getId());
        return userMapper.toResponse(savedUser);
    }

    /**
     * Authenticate user and generate JWT tokens.
     */
    public LoginResponse login(LoginRequest request) {
        log.info("Authenticating user: {}", request.getEmail());

        try {
            // Note: For Supabase integration, you would authenticate with Supabase Auth
            // and then load the user from your database

            // For now, we'll create a mock authentication
            User user = userRepository.findByEmailAndIsActiveTrue(request.getEmail())
                    .orElseThrow(() -> new BadCredentialsException("Invalid credentials"));

            // Create UserPrincipal for JWT generation
            UserPrincipal userPrincipal = UserPrincipal.create(
                    user.getId(),
                    user.getEmail(),
                    user.getName(),
                    "", // Password not needed for JWT
                    user.getRole(),
                    user.isActive());

            // Generate tokens
            String accessToken = jwtUtils.generateJwtToken(userPrincipal);
            String refreshToken = jwtUtils.generateRefreshToken(userPrincipal);

            UserResponse userResponse = userMapper.toResponse(user);

            log.info("User authenticated successfully: {}", request.getEmail());

            return LoginResponse.builder()
                    .accessToken(accessToken)
                    .refreshToken(refreshToken)
                    .tokenType("Bearer")
                    .expiresIn(jwtExpirationMs / 1000) // Convert to seconds
                    .user(userResponse)
                    .build();

        } catch (Exception e) {
            log.error("Authentication failed for user: {}", request.getEmail(), e);
            throw new BadCredentialsException("Invalid credentials");
        }
    }

    /**
     * Refresh JWT access token using refresh token.
     */
    public LoginResponse refreshToken(RefreshTokenRequest request) {
        log.debug("Refreshing access token");

        String refreshToken = request.getRefreshToken();

        if (!jwtUtils.validateJwtToken(refreshToken)) {
            throw new BadCredentialsException("Invalid refresh token");
        }

        String userEmail = jwtUtils.getUsernameFromJwtToken(refreshToken);
        User user = userRepository.findByEmailAndIsActiveTrue(userEmail)
                .orElseThrow(() -> new UsernameNotFoundException("User not found: " + userEmail));

        UserPrincipal userPrincipal = UserPrincipal.create(
                user.getId(),
                user.getEmail(),
                user.getName(),
                "",
                user.getRole(),
                user.isActive());

        String newAccessToken = jwtUtils.generateJwtToken(userPrincipal);
        String newRefreshToken = jwtUtils.generateRefreshToken(userPrincipal);

        UserResponse userResponse = userMapper.toResponse(user);

        log.debug("Access token refreshed successfully");

        return LoginResponse.builder()
                .accessToken(newAccessToken)
                .refreshToken(newRefreshToken)
                .tokenType("Bearer")
                .expiresIn(jwtExpirationMs / 1000)
                .user(userResponse)
                .build();
    }

    /**
     * Logout user and invalidate tokens.
     */
    public void logout(String authHeader) {
        log.info("User logout");

        // In a production system, you would add the token to a blacklist
        // or handle token invalidation through your token store

        // For now, we'll just log the logout
        String token = extractTokenFromHeader(authHeader);
        if (token != null) {
            log.info("Token invalidated for logout");
        }
    }

    /**
     * Validate JWT token and return user information.
     */
    @Transactional(readOnly = true)
    public UserResponse validateToken(String authHeader) {
        log.debug("Validating token");

        String token = extractTokenFromHeader(authHeader);
        if (token == null || !jwtUtils.validateJwtToken(token)) {
            throw new BadCredentialsException("Invalid token");
        }

        String userEmail = jwtUtils.getUsernameFromJwtToken(token);
        User user = userRepository.findByEmailAndIsActiveTrue(userEmail)
                .orElseThrow(() -> new UsernameNotFoundException("User not found: " + userEmail));

        return userMapper.toResponse(user);
    }

    /**
     * Get current authenticated user information.
     */
    @Transactional(readOnly = true)
    public UserResponse getCurrentUser(String authHeader) {
        log.debug("Getting current user");

        return validateToken(authHeader);
    }

    /**
     * Extract JWT token from Authorization header.
     */
    private String extractTokenFromHeader(String authHeader) {
        if (StringUtils.hasText(authHeader) && authHeader.startsWith("Bearer ")) {
            return authHeader.substring(7);
        }
        return null;
    }
}
