package com.uthsorgo.user.service;

import com.uthsorgo.security.UserPrincipal;
import com.uthsorgo.user.User;
import com.uthsorgo.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * UserDetailsService implementation for Spring Security authentication.
 * 
 * This service loads user details from the database and creates UserPrincipal
 * objects for authentication and authorization processes.
 * 
 * @author Uthsorgo Team
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class UserDetailsServiceImpl implements UserDetailsService {

    private final UserRepository userRepository;

    /**
     * Load user details by username (email in our case).
     * 
     * @param username the email address of the user
     * @return UserDetails object containing user information
     * @throws UsernameNotFoundException if user is not found or inactive
     */
    @Override
    @Transactional(readOnly = true)
    public UserDetails loadUserByUsername(String username) throws UsernameNotFoundException {
        log.debug("Loading user details for username: {}", username);

        User user = userRepository.findByEmailAndIsActiveTrue(username)
                .orElseThrow(() -> {
                    log.warn("User not found or inactive: {}", username);
                    return new UsernameNotFoundException("User not found or inactive: " + username);
                });

        log.debug("User found: {} with role: {}", user.getEmail(), user.getRole());

        return UserPrincipal.create(
                user.getId(),
                user.getEmail(),
                user.getName(),
                "", // Password should be handled separately for security
                user.getRole(),
                user.isActive());
    }

    /**
     * Load user details by user ID.
     * 
     * @param userId the UUID of the user
     * @return UserDetails object containing user information
     * @throws UsernameNotFoundException if user is not found or inactive
     */
    @Transactional(readOnly = true)
    public UserDetails loadUserById(java.util.UUID userId) throws UsernameNotFoundException {
        log.debug("Loading user details for user ID: {}", userId);

        User user = userRepository.findById(userId)
                .filter(User::isActive)
                .orElseThrow(() -> {
                    log.warn("User not found or inactive: {}", userId);
                    return new UsernameNotFoundException("User not found or inactive: " + userId);
                });

        log.debug("User found: {} with role: {}", user.getEmail(), user.getRole());

        return UserPrincipal.create(
                user.getId(),
                user.getEmail(),
                user.getName(),
                "", // Password should be handled separately for security
                user.getRole(),
                user.isActive());
    }
}
