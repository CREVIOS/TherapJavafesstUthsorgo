package com.uthsorgo.controller;

import com.uthsorgo.user.AdminUser;
import com.uthsorgo.user.repository.AdminUserRepository;
import com.uthsorgo.user.service.UserService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.Map;
import java.util.Optional;

/**
 * REST Controller for Admin Profile Management operations.
 * 
 * This controller provides admin profile management including:
 * - Get admin profile information
 * - Update admin profile information
 * - Update admin permissions
 * 
 * Security: All endpoints require ADMIN role.
 * 
 * @author Uthsorgo Team
 */
@RestController
@RequestMapping("/admin/profile")
@RequiredArgsConstructor
@Slf4j
@Tag(name = "Admin Profile Management", description = "APIs for admin profile management")
@SecurityRequirement(name = "Bearer Authentication")
public class AdminProfileController {

    private final AdminUserRepository adminUserRepository;
    private final UserService userService;

    @Operation(summary = "Get admin profile", description = "Retrieves the current admin's profile information")
    @ApiResponses(value = {
        @ApiResponse(responseCode = "200", description = "Admin profile retrieved successfully"),
        @ApiResponse(responseCode = "404", description = "Admin profile not found"),
        @ApiResponse(responseCode = "403", description = "Access denied - Admin role required")
    })
    @GetMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Map<String, Object>> getAdminProfile(Authentication authentication) {
        log.debug("Getting admin profile for user: {}", authentication.getName());
        
        try {
            // Get the current user's ID from authentication
            String userEmail = authentication.getName();
            Optional<AdminUser> adminUserOpt = adminUserRepository.findByEmail(userEmail);
            
            if (adminUserOpt.isEmpty()) {
                log.warn("Admin profile not found for user: {}", userEmail);
                return ResponseEntity.notFound().build();
            }
            
            AdminUser adminUser = adminUserOpt.get();
            
            // Build response with snake_case keys to match frontend expectations
            Map<String, Object> profile = new HashMap<>();
            profile.put("id", adminUser.getId().toString());
            profile.put("email", adminUser.getEmail());
            profile.put("name", adminUser.getName());
            profile.put("phone", adminUser.getPhone());
            profile.put("role", adminUser.getRole().toString());
            profile.put("is_active", adminUser.getIsActive());
            profile.put("profile_url", adminUser.getProfileUrl());
            profile.put("created_at", adminUser.getCreatedAt());
            profile.put("updated_at", adminUser.getUpdatedAt());
            
            // Admin-specific fields
            profile.put("access_level", adminUser.getAccessLevel());
            profile.put("department", adminUser.getDepartment());
            profile.put("permissions", adminUser.getPermissions());
            
            // Additional computed fields
            profile.put("display_title", adminUser.getDisplayTitle());
            profile.put("is_super_admin", adminUser.isSuperAdmin());
            profile.put("can_manage_users", adminUser.canManageUsers());
            profile.put("can_view_reports", adminUser.canViewReports());
            profile.put("can_manage_settings", adminUser.canManageSettings());
            profile.put("can_access_patient_data", adminUser.canAccessPatientData());
            profile.put("can_manage_providers", adminUser.canManageProviders());
            profile.put("is_profile_complete", adminUser.isProfileComplete());
            
            return ResponseEntity.ok(profile);
            
        } catch (Exception e) {
            log.error("Error getting admin profile for user: {}", authentication.getName(), e);
            return ResponseEntity.internalServerError().build();
        }
    }

    @Operation(summary = "Update admin profile", description = "Updates the current admin's profile information")
    @ApiResponses(value = {
        @ApiResponse(responseCode = "200", description = "Admin profile updated successfully"),
        @ApiResponse(responseCode = "404", description = "Admin profile not found"),
        @ApiResponse(responseCode = "403", description = "Access denied - Admin role required"),
        @ApiResponse(responseCode = "400", description = "Invalid input data")
    })
    @PutMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Map<String, Object>> updateAdminProfile(
            @RequestBody Map<String, Object> updateData,
            Authentication authentication) {
        
        log.debug("Updating admin profile for user: {}", authentication.getName());
        
        try {
            String userEmail = authentication.getName();
            Optional<AdminUser> adminUserOpt = adminUserRepository.findByEmail(userEmail);
            
            if (adminUserOpt.isEmpty()) {
                log.warn("Admin profile not found for user: {}", userEmail);
                return ResponseEntity.notFound().build();
            }
            
            AdminUser adminUser = adminUserOpt.get();
            boolean updated = false;
            
            // Update basic user fields
            if (updateData.containsKey("name")) {
                String name = (String) updateData.get("name");
                if (name != null && !name.trim().isEmpty()) {
                    adminUser.setName(name.trim());
                    updated = true;
                }
            }
            
            if (updateData.containsKey("phone")) {
                String phone = (String) updateData.get("phone");
                adminUser.setPhone(phone);
                updated = true;
            }
            
            // Update admin-specific fields
            if (updateData.containsKey("access_level")) {
                String accessLevel = (String) updateData.get("access_level");
                if (accessLevel != null && !accessLevel.trim().isEmpty()) {
                    adminUser.setAccessLevel(accessLevel.trim());
                    updated = true;
                }
            }
            
            if (updateData.containsKey("department")) {
                String department = (String) updateData.get("department");
                adminUser.setDepartment(department);
                updated = true;
            }
            
            if (updateData.containsKey("permissions")) {
                @SuppressWarnings("unchecked")
                Map<String, Object> permissions = (Map<String, Object>) updateData.get("permissions");
                adminUser.setPermissions(permissions);
                updated = true;
            }
            
            if (updated) {
                adminUserRepository.save(adminUser);
                log.info("Admin profile updated successfully for user: {}", userEmail);
            }
            
            // Return updated profile
            Map<String, Object> response = new HashMap<>();
            response.put("success", true);
            response.put("message", "Admin profile updated successfully");
            response.put("profile", Map.of(
                "id", adminUser.getId().toString(),
                "email", adminUser.getEmail(),
                "name", adminUser.getName(),
                "phone", adminUser.getPhone(),
                "access_level", adminUser.getAccessLevel(),
                "department", adminUser.getDepartment(),
                "permissions", adminUser.getPermissions(),
                "updated_at", adminUser.getUpdatedAt()
            ));
            
            return ResponseEntity.ok(response);
            
        } catch (Exception e) {
            log.error("Error updating admin profile for user: {}", authentication.getName(), e);
            Map<String, Object> errorResponse = new HashMap<>();
            errorResponse.put("success", false);
            errorResponse.put("message", "Failed to update admin profile: " + e.getMessage());
            return ResponseEntity.internalServerError().body(errorResponse);
        }
    }

    @Operation(summary = "Update admin permissions", description = "Updates the current admin's permissions")
    @ApiResponses(value = {
        @ApiResponse(responseCode = "200", description = "Admin permissions updated successfully"),
        @ApiResponse(responseCode = "404", description = "Admin profile not found"),
        @ApiResponse(responseCode = "403", description = "Access denied - Admin role required")
    })
    @PutMapping("/permissions")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Map<String, Object>> updateAdminPermissions(
            @RequestBody Map<String, Object> permissionsData,
            Authentication authentication) {
        
        log.debug("Updating admin permissions for user: {}", authentication.getName());
        
        try {
            String userEmail = authentication.getName();
            Optional<AdminUser> adminUserOpt = adminUserRepository.findByEmail(userEmail);
            
            if (adminUserOpt.isEmpty()) {
                log.warn("Admin profile not found for user: {}", userEmail);
                return ResponseEntity.notFound().build();
            }
            
            AdminUser adminUser = adminUserOpt.get();
            
            @SuppressWarnings("unchecked")
            Map<String, Object> permissions = (Map<String, Object>) permissionsData.get("permissions");
            if (permissions != null) {
                adminUser.setPermissions(permissions);
                adminUserRepository.save(adminUser);
                log.info("Admin permissions updated successfully for user: {}", userEmail);
            }
            
            Map<String, Object> response = new HashMap<>();
            response.put("success", true);
            response.put("message", "Admin permissions updated successfully");
            response.put("permissions", adminUser.getPermissions());
            
            return ResponseEntity.ok(response);
            
        } catch (Exception e) {
            log.error("Error updating admin permissions for user: {}", authentication.getName(), e);
            Map<String, Object> errorResponse = new HashMap<>();
            errorResponse.put("success", false);
            errorResponse.put("message", "Failed to update admin permissions: " + e.getMessage());
            return ResponseEntity.internalServerError().body(errorResponse);
        }
    }

    @Operation(summary = "Get admin statistics", description = "Retrieves statistics about the current admin's account")
    @ApiResponses(value = {
        @ApiResponse(responseCode = "200", description = "Admin statistics retrieved successfully"),
        @ApiResponse(responseCode = "404", description = "Admin profile not found"),
        @ApiResponse(responseCode = "403", description = "Access denied - Admin role required")
    })
    @GetMapping("/statistics")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Map<String, Object>> getAdminStatistics(Authentication authentication) {
        log.debug("Getting admin statistics for user: {}", authentication.getName());
        
        try {
            String userEmail = authentication.getName();
            Optional<AdminUser> adminUserOpt = adminUserRepository.findByEmail(userEmail);
            
            if (adminUserOpt.isEmpty()) {
                log.warn("Admin profile not found for user: {}", userEmail);
                return ResponseEntity.notFound().build();
            }
            
            AdminUser adminUser = adminUserOpt.get();
            
            // Build statistics
            Map<String, Object> stats = new HashMap<>();
            stats.put("account_created", adminUser.getCreatedAt());
            stats.put("last_updated", adminUser.getUpdatedAt());
            stats.put("access_level", adminUser.getAccessLevel());
            stats.put("department", adminUser.getDepartment());
            stats.put("is_super_admin", adminUser.isSuperAdmin());
            stats.put("permissions_count", adminUser.getPermissions() != null ? adminUser.getPermissions().size() : 0);
            stats.put("profile_completion", adminUser.isProfileComplete() ? 100 : 75);
            
            // Add capability flags
            Map<String, Boolean> capabilities = new HashMap<>();
            capabilities.put("can_manage_users", adminUser.canManageUsers());
            capabilities.put("can_view_reports", adminUser.canViewReports());
            capabilities.put("can_manage_settings", adminUser.canManageSettings());
            capabilities.put("can_access_patient_data", adminUser.canAccessPatientData());
            capabilities.put("can_manage_providers", adminUser.canManageProviders());
            stats.put("capabilities", capabilities);
            
            return ResponseEntity.ok(stats);
            
        } catch (Exception e) {
            log.error("Error getting admin statistics for user: {}", authentication.getName(), e);
            return ResponseEntity.internalServerError().build();
        }
    }
}