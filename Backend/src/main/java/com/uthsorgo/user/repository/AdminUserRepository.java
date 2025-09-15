package com.uthsorgo.user.repository;

import com.uthsorgo.user.AdminUser;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

/**
 * Repository interface for AdminUser entity operations.
 * 
 * This repository provides admin-specific CRUD operations and queries,
 * including access level filtering, department searches, and permission checks.
 * 
 * @author Uthsorgo Team
 */
@Repository
public interface AdminUserRepository extends JpaRepository<AdminUser, UUID> {

    /**
     * Find admin by email.
     */
    Optional<AdminUser> findByEmail(String email);

    /**
     * Find active admins.
     */
    List<AdminUser> findByIsActiveTrue();

    /**
     * Find active admins with pagination.
     */
    Page<AdminUser> findByIsActiveTrue(Pageable pageable);

    /**
     * Find admins by access level.
     */
    List<AdminUser> findByAccessLevelIgnoreCaseAndIsActiveTrue(String accessLevel);

    /**
     * Find admins by department.
     */
    List<AdminUser> findByDepartmentIgnoreCaseAndIsActiveTrue(String department);

    /**
     * Find admins by access level and department.
     */
    List<AdminUser> findByAccessLevelIgnoreCaseAndDepartmentIgnoreCaseAndIsActiveTrue(
            String accessLevel, String department);

    /**
     * Find super admins.
     */
    @Query("SELECT a FROM AdminUser a WHERE " +
            "(UPPER(a.accessLevel) = 'SUPER_ADMIN' OR UPPER(a.accessLevel) = 'SYSTEM_ADMIN') " +
            "AND a.isActive = true")
    List<AdminUser> findSuperAdmins();

    /**
     * Search admins by name, email, or department.
     */
    @Query("SELECT a FROM AdminUser a WHERE " +
            "(LOWER(a.name) LIKE LOWER(CONCAT('%', :searchTerm, '%')) OR " +
            "LOWER(a.email) LIKE LOWER(CONCAT('%', :searchTerm, '%')) OR " +
            "LOWER(a.department) LIKE LOWER(CONCAT('%', :searchTerm, '%'))) " +
            "AND a.isActive = true")
    Page<AdminUser> searchAdmins(@Param("searchTerm") String searchTerm, Pageable pageable);

    /**
     * Find admins with specific permission.
     * Use a native PostgreSQL JSONB path query for robust matching.
     */
    @Query(value = "SELECT * FROM admin_users a " +
            "WHERE a.is_active = true AND " +
            "      COALESCE( (a.permissions #>> string_to_array(:permission, '.')), 'false') = 'true'", nativeQuery = true)
    List<AdminUser> findByPermission(@Param("permission") String permission);

    /**
     * Find admins who can manage users.
     */
    @Query(value = "SELECT * FROM admin_users a WHERE a.is_active = true AND (" +
            "      UPPER(a.access_level) IN ('SUPER_ADMIN','SYSTEM_ADMIN') OR " +
            "      COALESCE((a.permissions #>> '{user,manage}'),'false') = 'true' OR " +
            "      COALESCE((a.permissions #>> '{user,create}'),'false') = 'true' OR " +
            "      COALESCE((a.permissions #>> '{user,update}'),'false') = 'true' )", nativeQuery = true)
    List<AdminUser> findUserManagementAdmins();

    /**
     * Find admins who can view reports.
     */
    @Query(value = "SELECT * FROM admin_users a WHERE a.is_active = true AND (" +
            "      UPPER(a.access_level) IN ('SUPER_ADMIN','SYSTEM_ADMIN') OR " +
            "      COALESCE((a.permissions #>> '{reports,view}'),'false') = 'true' OR " +
            "      COALESCE((a.permissions #>> '{analytics,view}'),'false') = 'true' )", nativeQuery = true)
    List<AdminUser> findReportViewingAdmins();

    /**
     * Count admins by access level.
     */
    long countByAccessLevelIgnoreCaseAndIsActiveTrue(String accessLevel);

    /**
     * Count admins by department.
     */
    long countByDepartmentIgnoreCaseAndIsActiveTrue(String department);

    /**
     * Find admins by multiple access levels.
     */
    List<AdminUser> findByAccessLevelInIgnoreCaseAndIsActiveTrue(List<String> accessLevels);

    /**
     * Find admins by multiple departments.
     */
    List<AdminUser> findByDepartmentInIgnoreCaseAndIsActiveTrue(List<String> departments);

    /**
     * Get admin statistics by access level.
     */
    @Query("SELECT a.accessLevel, COUNT(a) FROM AdminUser a " +
            "WHERE a.isActive = true GROUP BY a.accessLevel")
    List<Object[]> getAdminStatisticsByAccessLevel();

    /**
     * Get admin statistics by department.
     */
    @Query("SELECT a.department, COUNT(a) FROM AdminUser a " +
            "WHERE a.isActive = true AND a.department IS NOT NULL GROUP BY a.department")
    List<Object[]> getAdminStatisticsByDepartment();

    /**
     * Find admins with incomplete profiles (missing department).
     */
    @Query("SELECT a FROM AdminUser a WHERE " +
            "(a.department IS NULL OR a.department = '') AND a.isActive = true")
    List<AdminUser> findAdminsWithIncompleteProfiles();

    /**
     * Find recently registered admins.
     */
    @Query("SELECT a FROM AdminUser a WHERE a.createdAt >= :date AND a.isActive = true")
    List<AdminUser> findRecentlyRegisteredAdmins(@Param("date") java.time.Instant date);

    /**
     * Count total active admins.
     */
    long countByIsActiveTrue();

    /**
     * Find admins by department containing search term.
     */
    List<AdminUser> findByDepartmentContainingIgnoreCaseAndIsActiveTrue(String departmentTerm);

    /**
     * Find admins with system-level access.
     */
    @Query("SELECT a FROM AdminUser a WHERE " +
            "UPPER(a.accessLevel) IN ('SUPER_ADMIN', 'SYSTEM_ADMIN', 'SYSTEM_ADMINISTRATOR') " +
            "AND a.isActive = true")
    List<AdminUser> findSystemLevelAdmins();

    /**
     * Find department administrators.
     */
    @Query("SELECT a FROM AdminUser a WHERE " +
            "UPPER(a.accessLevel) LIKE '%DEPARTMENT%' AND a.isActive = true")
    List<AdminUser> findDepartmentAdministrators();

    /**
     * Find read-only admins.
     */
    @Query("SELECT a FROM AdminUser a WHERE " +
            "UPPER(a.accessLevel) LIKE '%READ%ONLY%' AND a.isActive = true")
    List<AdminUser> findReadOnlyAdmins();

    /**
     * Check if admin exists with specific access level in department.
     */
    boolean existsByAccessLevelIgnoreCaseAndDepartmentIgnoreCaseAndIsActiveTrue(
            String accessLevel, String department);
}
