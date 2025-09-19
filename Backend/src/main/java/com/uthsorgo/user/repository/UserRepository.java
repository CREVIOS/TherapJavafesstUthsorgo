package com.uthsorgo.user.repository;

import com.uthsorgo.user.User;
import com.uthsorgo.user.enums.UserRole;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

/**
 * Repository interface for User entity operations.
 * 
 * This repository provides CRUD operations and custom queries for users,
 * including role-based filtering, search functionality, and user management.
 * 
 * @author Uthsorgo Team
 */
@Repository
public interface UserRepository extends JpaRepository<User, UUID> {

       /**
        * Find user by email address.
        */
       Optional<User> findByEmail(String email);

       /**
        * Find user by email and check if active.
        */
       Optional<User> findByEmailAndIsActiveTrue(String email);

       /**
        * Check if user exists by email.
        */
       boolean existsByEmail(String email);

       /**
        * Find users by role.
        */
       List<User> findByRole(UserRole role);

       /**
        * Find active users by role with pagination.
        */
       Page<User> findByRoleAndIsActiveTrue(UserRole role, Pageable pageable);

       /**
        * Find users by role and active status.
        */
       List<User> findByRoleAndIsActive(UserRole role, boolean isActive);

       /**
        * Find users created within a date range.
        */
       List<User> findByCreatedAtBetween(Instant startDate, Instant endDate);

       /**
        * Search users by name or email containing the search term.
        */
       @Query("SELECT u FROM User u WHERE " +
                     "(LOWER(u.name) LIKE LOWER(CONCAT('%', :searchTerm, '%')) OR " +
                     "LOWER(u.email) LIKE LOWER(CONCAT('%', :searchTerm, '%'))) " +
                     "AND u.isActive = true")
       Page<User> searchActiveUsers(@Param("searchTerm") String searchTerm, Pageable pageable);

       /**
        * Search users by name or email and role.
        */
       @Query("SELECT u FROM User u WHERE " +
                     "(LOWER(u.name) LIKE LOWER(CONCAT('%', :searchTerm, '%')) OR " +
                     "LOWER(u.email) LIKE LOWER(CONCAT('%', :searchTerm, '%'))) " +
                     "AND u.role = :role AND u.isActive = true")
       Page<User> searchActiveUsersByRole(@Param("searchTerm") String searchTerm,
                     @Param("role") UserRole role,
                     Pageable pageable);

       /**
        * Count users by role.
        */
       long countByRole(UserRole role);

       /**
        * Count active users by role.
        */
       long countByRoleAndIsActiveTrue(UserRole role);

       /**
        * Find recently registered users (last N days).
        */
       @Query("SELECT u FROM User u WHERE u.createdAt >= :sinceDate ORDER BY u.createdAt DESC")
       List<User> findRecentlyRegistered(@Param("sinceDate") Instant sinceDate);

       /**
        * Find users by phone number.
        */
       List<User> findByPhone(String phone);

       /**
        * Find users with incomplete profiles (missing phone).
        */
       @Query("SELECT u FROM User u WHERE u.phone IS NULL OR u.phone = '' AND u.isActive = true")
       List<User> findUsersWithIncompleteProfiles();

       /**
        * Deactivate user by ID.
        */
       @Query("UPDATE User u SET u.isActive = false WHERE u.id = :userId")
       void deactivateUser(@Param("userId") UUID userId);

       /**
        * Activate user by ID.
        */
       @Query("UPDATE User u SET u.isActive = true WHERE u.id = :userId")
       void activateUser(@Param("userId") UUID userId);

       /**
        * Find users by multiple IDs.
        */
       List<User> findByIdIn(List<UUID> userIds);

       /**
        * Check if user ID exists and is active.
        */
       boolean existsByIdAndIsActiveTrue(UUID userId);

       /**
        * Count all active users.
        */
       long countByIsActiveTrue();

       /**
        * Get user statistics by role.
        */
       @Query("SELECT u.role, COUNT(u), " +
                     "SUM(CASE WHEN u.isActive = true THEN 1 ELSE 0 END) as activeCount " +
                     "FROM User u GROUP BY u.role")
       List<Object[]> getUserStatisticsByRole();

       /**
        * Find users registered in the last N days.
        */
       @Query("SELECT u FROM User u WHERE u.createdAt >= :date AND u.isActive = true")
       List<User> findNewUsersInLastDays(@Param("date") Instant date);

       /**
        * Find users that haven't logged in recently (based on created_at).
        */
       @Query("SELECT u FROM User u WHERE u.createdAt < :date AND u.isActive = true")
       List<User> findInactiveUsers(@Param("date") Instant date);

       /**
        * Count users created after a specific date.
        */
       long countByCreatedAtAfter(Instant date);

       /**
        * Count users by role created after a specific date.
        */
       long countByRoleAndCreatedAtAfter(UserRole role, Instant date);
}
