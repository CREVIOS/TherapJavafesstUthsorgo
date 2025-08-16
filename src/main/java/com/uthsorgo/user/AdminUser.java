package com.uthsorgo.user;

import com.uthsorgo.user.enums.UserRole;
import jakarta.persistence.*;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.EqualsAndHashCode;
import lombok.NoArgsConstructor;
import lombok.experimental.SuperBuilder;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.util.Map;

/**
 * Admin User entity extending the base User class.
 * 
 * This entity maps to the 'admin_users' table and contains
 * admin-specific information including:
 * - Access level and department
 * - Permissions configuration
 * - Administrative capabilities
 * 
 * @author Uthsorgo Team
 */
@Entity
@Table(name = "admin_users")
@PrimaryKeyJoinColumn(name = "user_id")
@DiscriminatorValue("ADMIN")
@Data
@EqualsAndHashCode(callSuper = true)
@NoArgsConstructor
@AllArgsConstructor
@SuperBuilder
public class AdminUser extends User {

    @NotBlank(message = "Access level is required")
    @Size(max = 50, message = "Access level must not exceed 50 characters")
    @Column(name = "access_level", nullable = false, length = 50)
    private String accessLevel;

    @Size(max = 100, message = "Department must not exceed 100 characters")
    @Column(name = "department", length = 100)
    private String department;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "permissions", columnDefinition = "JSONB")
    private Map<String, Object> permissions;

    /**
     * Constructor for creating a new admin user.
     */
    public AdminUser(String email, String name, String phone, String accessLevel, String department) {
        super();
        setEmail(email);
        setName(name);
        setPhone(phone);
        setRole(UserRole.ADMIN);
        this.accessLevel = accessLevel;
        this.department = department;
    }

    /**
     * Check if admin has a specific permission.
     */
    public boolean hasPermission(String permission) {
        if (permissions == null) {
            return false;
        }

        // Check direct permission
        if (permissions.containsKey(permission)) {
            Object value = permissions.get(permission);
            return value instanceof Boolean ? (Boolean) value : true;
        }

        // Check permission in nested objects
        String[] parts = permission.split("\\.");
        Map<String, Object> current = permissions;

        for (int i = 0; i < parts.length - 1; i++) {
            Object next = current.get(parts[i]);
            if (!(next instanceof Map)) {
                return false;
            }
            current = (Map<String, Object>) next;
        }

        Object value = current.get(parts[parts.length - 1]);
        return value instanceof Boolean ? (Boolean) value : value != null;
    }

    /**
     * Add a permission to the admin's permissions.
     */
    public void addPermission(String permission, boolean granted) {
        if (permissions == null) {
            permissions = new java.util.HashMap<>();
        }
        permissions.put(permission, granted);
    }

    /**
     * Remove a permission from the admin's permissions.
     */
    public void removePermission(String permission) {
        if (permissions != null) {
            permissions.remove(permission);
        }
    }

    /**
     * Check if admin is a super admin (highest access level).
     */
    public boolean isSuperAdmin() {
        return "SUPER_ADMIN".equalsIgnoreCase(accessLevel) ||
                "SYSTEM_ADMIN".equalsIgnoreCase(accessLevel);
    }

    /**
     * Check if admin can manage users.
     */
    public boolean canManageUsers() {
        return isSuperAdmin() ||
                hasPermission("user.manage") ||
                hasPermission("user.create") ||
                hasPermission("user.update") ||
                hasPermission("user.delete");
    }

    /**
     * Check if admin can view system reports.
     */
    public boolean canViewReports() {
        return isSuperAdmin() ||
                hasPermission("reports.view") ||
                hasPermission("analytics.view");
    }

    /**
     * Check if admin can manage system settings.
     */
    public boolean canManageSettings() {
        return isSuperAdmin() ||
                hasPermission("settings.manage") ||
                hasPermission("system.configure");
    }

    /**
     * Check if admin can access patient data.
     */
    public boolean canAccessPatientData() {
        return isSuperAdmin() ||
                hasPermission("patient.view") ||
                hasPermission("health.data.view");
    }

    /**
     * Check if admin can manage providers.
     */
    public boolean canManageProviders() {
        return isSuperAdmin() ||
                hasPermission("provider.manage") ||
                hasPermission("provider.approve");
    }

    /**
     * Get the admin's display title.
     */
    public String getDisplayTitle() {
        String title = switch (accessLevel.toUpperCase()) {
            case "SUPER_ADMIN", "SYSTEM_ADMIN" -> "System Administrator";
            case "DEPARTMENT_ADMIN" -> "Department Administrator";
            case "SUPPORT_ADMIN" -> "Support Administrator";
            case "READ_ONLY_ADMIN" -> "Read-Only Administrator";
            default -> "Administrator";
        };

        if (department != null && !department.trim().isEmpty()) {
            title += " - " + department;
        }

        return title;
    }

    /**
     * Check if the admin profile is complete.
     */
    public boolean isProfileComplete() {
        return accessLevel != null && !accessLevel.trim().isEmpty();
    }
}