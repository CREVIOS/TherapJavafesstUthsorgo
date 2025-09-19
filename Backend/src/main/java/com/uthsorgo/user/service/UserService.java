package com.uthsorgo.user.service;

import com.uthsorgo.user.User;
import com.uthsorgo.user.enums.UserRole;
import com.uthsorgo.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

/**
 * Service class for User entity operations.
 * 
 * This service provides business logic for user management including:
 * - User CRUD operations
 * - User search and filtering
 * - Account activation/deactivation
 * - User statistics and analytics
 * 
 * @author Uthsorgo Team
 */
@Service
@RequiredArgsConstructor
@Slf4j
@Transactional
public class UserService {

    private final UserRepository userRepository;

    /**
     * Create a new user.
     */
    @CacheEvict(value = "users", allEntries = true)
    public User createUser(User user) {
        log.info("Creating new user with email: {}", user.getEmail());

        if (userRepository.existsByEmail(user.getEmail())) {
            throw new IllegalArgumentException("User with email already exists: " + user.getEmail());
        }

        User savedUser = userRepository.save(user);
        log.info("User created successfully with ID: {}", savedUser.getId());
        return savedUser;
    }

    /**
     * Update an existing user.
     */
    @CacheEvict(value = { "users", "user-profiles" }, key = "#user.id")
    public User updateUser(User user) {
        log.info("Updating user with ID: {}", user.getId());

        if (!userRepository.existsById(user.getId())) {
            throw new IllegalArgumentException("User not found with ID: " + user.getId());
        }

        User updatedUser = userRepository.save(user);
        log.info("User updated successfully with ID: {}", updatedUser.getId());
        return updatedUser;
    }

    /**
     * Find user by ID.
     */
    @Cacheable(value = "users", key = "#userId")
    @Transactional(readOnly = true)
    public Optional<User> findById(UUID userId) {
        log.debug("Finding user by ID: {}", userId);
        return userRepository.findById(userId);
    }

    /**
     * Find user by email.
     */
    @Transactional(readOnly = true)
    public Optional<User> findByEmail(String email) {
        log.debug("Finding user by email: {}", email);
        return userRepository.findByEmail(email);
    }

    /**
     * Find active user by email.
     */
    @Transactional(readOnly = true)
    public Optional<User> findActiveByEmail(String email) {
        log.debug("Finding active user by email: {}", email);
        return userRepository.findByEmailAndIsActiveTrue(email);
    }

    /**
     * Get all users with pagination.
     */
    @Transactional(readOnly = true)
    public Page<User> getAllUsers(Pageable pageable) {
        log.debug("Getting all users with pagination");
        return userRepository.findAll(pageable);
    }

    /**
     * Get users by role with pagination.
     */
    @Transactional(readOnly = true)
    public Page<User> getUsersByRole(UserRole role, Pageable pageable) {
        log.debug("Getting users by role: {}", role);
        return userRepository.findByRoleAndIsActiveTrue(role, pageable);
    }

    /**
     * Search users by term.
     */
    @Transactional(readOnly = true)
    public Page<User> searchUsers(String searchTerm, Pageable pageable) {
        log.debug("Searching users with term: {}", searchTerm);
        return userRepository.searchActiveUsers(searchTerm, pageable);
    }

    /**
     * Search users by term and role.
     */
    @Transactional(readOnly = true)
    public Page<User> searchUsersByRole(String searchTerm, UserRole role, Pageable pageable) {
        log.debug("Searching users with term: {} and role: {}", searchTerm, role);
        return userRepository.searchActiveUsersByRole(searchTerm, role, pageable);
    }

    /**
     * Activate user account.
     */
    @CacheEvict(value = { "users", "user-profiles" }, key = "#userId")
    public void activateUser(UUID userId) {
        log.info("Activating user with ID: {}", userId);

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("User not found with ID: " + userId));

        user.activate();
        userRepository.save(user);

        log.info("User activated successfully with ID: {}", userId);
    }

    /**
     * Deactivate user account.
     */
    @CacheEvict(value = { "users", "user-profiles" }, key = "#userId")
    public void deactivateUser(UUID userId) {
        log.info("Deactivating user with ID: {}", userId);

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("User not found with ID: " + userId));

        user.deactivate();
        userRepository.save(user);

        log.info("User deactivated successfully with ID: {}", userId);
    }

    /**
     * Delete user (soft delete by deactivation).
     */
    @CacheEvict(value = { "users", "user-profiles" }, key = "#userId")
    public void deleteUser(UUID userId) {
        log.info("Deleting (deactivating) user with ID: {}", userId);
        deactivateUser(userId);
    }

    /**
     * Check if user exists by email.
     */
    @Transactional(readOnly = true)
    public boolean existsByEmail(String email) {
        return userRepository.existsByEmail(email);
    }

    /**
     * Check if user exists and is active.
     */
    @Transactional(readOnly = true)
    public boolean existsActiveUser(UUID userId) {
        return userRepository.existsByIdAndIsActiveTrue(userId);
    }

    /**
     * Get user count by role.
     */
    @Transactional(readOnly = true)
    public long getUserCountByRole(UserRole role) {
        return userRepository.countByRoleAndIsActiveTrue(role);
    }

    /**
     * Get total active user count.
     */
    @Transactional(readOnly = true)
    public long getTotalActiveUserCount() {
        return userRepository.countByIsActiveTrue();
    }

    /**
     * Get recently registered users (last 30 days).
     */
    @Transactional(readOnly = true)
    public List<User> getRecentlyRegisteredUsers() {
        Instant thirtyDaysAgo = Instant.now().minus(30, ChronoUnit.DAYS);
        return userRepository.findRecentlyRegistered(thirtyDaysAgo);
    }

    /**
     * Get users with incomplete profiles.
     */
    @Transactional(readOnly = true)
    public List<User> getUsersWithIncompleteProfiles() {
        return userRepository.findUsersWithIncompleteProfiles();
    }

    /**
     * Get user statistics by role.
     */
    @Transactional(readOnly = true)
    public List<Object[]> getUserStatisticsByRole() {
        return userRepository.getUserStatisticsByRole();
    }

    /**
     * Get inactive users (haven't been updated in last 90 days).
     */
    @Transactional(readOnly = true)
    public List<User> getInactiveUsers() {
        Instant ninetyDaysAgo = Instant.now().minus(90, ChronoUnit.DAYS);
        return userRepository.findInactiveUsers(ninetyDaysAgo);
    }

    /**
     * Get users by multiple IDs.
     */
    @Transactional(readOnly = true)
    public List<User> getUsersByIds(List<UUID> userIds) {
        return userRepository.findByIdIn(userIds);
    }

    /**
     * Update user phone number.
     */
    @CacheEvict(value = { "users", "user-profiles" }, key = "#userId")
    public void updateUserPhone(UUID userId, String phone) {
        log.info("Updating phone for user with ID: {}", userId);

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("User not found with ID: " + userId));

        user.setPhone(phone);
        userRepository.save(user);

        log.info("Phone updated successfully for user with ID: {}", userId);
    }

    /**
     * Update user name.
     */
    @CacheEvict(value = { "users", "user-profiles" }, key = "#userId")
    public void updateUserName(UUID userId, String name) {
        log.info("Updating name for user with ID: {}", userId);

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("User not found with ID: " + userId));

        user.setName(name);
        userRepository.save(user);

        log.info("Name updated successfully for user with ID: {}", userId);
    }

    /**
     * Batch activate users.
     */
    @CacheEvict(value = { "users", "user-profiles" }, allEntries = true)
    public void batchActivateUsers(List<UUID> userIds) {
        log.info("Batch activating {} users", userIds.size());

        List<User> users = userRepository.findByIdIn(userIds);
        users.forEach(User::activate);
        userRepository.saveAll(users);

        log.info("Batch activation completed for {} users", users.size());
    }

    /**
     * Batch deactivate users.
     */
    @CacheEvict(value = { "users", "user-profiles" }, allEntries = true)
    public void batchDeactivateUsers(List<UUID> userIds) {
        log.info("Batch deactivating {} users", userIds.size());

        List<User> users = userRepository.findByIdIn(userIds);
        users.forEach(User::deactivate);
        userRepository.saveAll(users);

        log.info("Batch deactivation completed for {} users", users.size());
    }

    /**
     * Get total user count.
     */
    @Transactional(readOnly = true)
    public long getTotalUserCount() {
        return userRepository.count();
    }

    /**
     * Get recent user count for specified days.
     */
    @Transactional(readOnly = true)
    public long getRecentUserCount(int days) {
        Instant daysAgo = Instant.now().minus(days, ChronoUnit.DAYS);
        return userRepository.countByCreatedAtAfter(daysAgo);
    }

    /**
     * Get recent user count by role for specified days.
     */
    @Transactional(readOnly = true)
    public long getRecentUserCountByRole(UserRole role, int days) {
        Instant daysAgo = Instant.now().minus(days, ChronoUnit.DAYS);
        return userRepository.countByRoleAndCreatedAtAfter(role, daysAgo);
    }
}
