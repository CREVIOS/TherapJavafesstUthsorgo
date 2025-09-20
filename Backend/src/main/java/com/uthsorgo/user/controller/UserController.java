package com.uthsorgo.user.controller;

import com.uthsorgo.user.User;
import com.uthsorgo.user.dto.UserCreateRequest;
import com.uthsorgo.user.dto.UserResponse;
import com.uthsorgo.user.dto.UserUpdateRequest;
import com.uthsorgo.user.enums.UserRole;
import com.uthsorgo.user.mapper.UserMapper;
import com.uthsorgo.user.service.UserService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import com.uthsorgo.security.UserPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.UUID;

/**
 * REST Controller for User management operations.
 * 
 * This controller provides comprehensive user management endpoints including:
 * - CRUD operations for users
 * - Search and filtering capabilities
 * - User statistics and analytics
 * - Batch operations
 * 
 * Security: Most endpoints require ADMIN role, except for profile operations.
 * 
 * @author Uthsorgo Team
 */
@RestController
@RequestMapping("/users")
@RequiredArgsConstructor
@Slf4j
@Tag(name = "User Management", description = "APIs for managing users in the healthcare system")
@SecurityRequirement(name = "Bearer Authentication")
public class UserController {

        private final UserService userService;
        private final UserMapper userMapper;

        @Operation(summary = "Create a new user", description = "Creates a new user account with the specified role and information")
        @ApiResponses(value = {
                        @ApiResponse(responseCode = "201", description = "User created successfully", content = @Content(schema = @Schema(implementation = UserResponse.class))),
                        @ApiResponse(responseCode = "400", description = "Invalid request data"),
                        @ApiResponse(responseCode = "409", description = "User with email already exists"),
                        @ApiResponse(responseCode = "403", description = "Access denied - Admin role required")
        })
        @PostMapping
        @PreAuthorize("hasRole('ADMIN')")
        public ResponseEntity<UserResponse> createUser(
                        @Valid @RequestBody UserCreateRequest request) {

                log.info("Creating user with email: {}", request.getEmail());

                User user = userMapper.toEntity(request);
                User savedUser = userService.createUser(user);
                UserResponse response = userMapper.toResponse(savedUser);

                return ResponseEntity.status(HttpStatus.CREATED).body(response);
        }

        @Operation(summary = "Get current user profile", description = "Returns the profile of the authenticated user from JWT")
        @ApiResponses(value = {
                        @ApiResponse(responseCode = "200", description = "Profile retrieved", content = @Content(schema = @Schema(implementation = UserResponse.class)))
        })
        @GetMapping("/profile")
        @PreAuthorize("isAuthenticated()")
        public ResponseEntity<UserResponse> getOwnProfile(@AuthenticationPrincipal UserPrincipal principal) {
                return userService.findById(principal.getId())
                                .map(userMapper::toResponse)
                                .map(ResponseEntity::ok)
                                .orElse(ResponseEntity.notFound().build());
        }

        @Operation(summary = "Update current user profile", description = "Updates the authenticated user's profile")
        @ApiResponses(value = {
                        @ApiResponse(responseCode = "200", description = "Profile updated", content = @Content(schema = @Schema(implementation = UserResponse.class)))
        })
        @PutMapping("/profile")
        @PreAuthorize("isAuthenticated()")
        public ResponseEntity<UserResponse> updateOwnProfile(@AuthenticationPrincipal UserPrincipal principal,
                        @Valid @RequestBody UserUpdateRequest request) {
                return userService.findById(principal.getId())
                                .map(user -> {
                                        userMapper.updateEntityFromRequest(request, user);
                                        User updated = userService.updateUser(user);
                                        return ResponseEntity.ok(userMapper.toResponse(updated));
                                })
                                .orElse(ResponseEntity.notFound().build());
        }

        @Operation(summary = "Get user by ID", description = "Retrieves a user by their unique identifier")
        @ApiResponses(value = {
                        @ApiResponse(responseCode = "200", description = "User found", content = @Content(schema = @Schema(implementation = UserResponse.class))),
                        @ApiResponse(responseCode = "404", description = "User not found"),
                        @ApiResponse(responseCode = "403", description = "Access denied")
        })
        @GetMapping("/{userId}")
        @PreAuthorize("permitAll()")
        public ResponseEntity<UserResponse> getUserById(
                        @Parameter(description = "User ID", example = "123e4567-e89b-12d3-a456-426614174000") @PathVariable UUID userId) {

                log.debug("Getting user by ID: {}", userId);

                return userService.findById(userId)
                                .map(userMapper::toResponse)
                                .map(ResponseEntity::ok)
                                .orElse(ResponseEntity.notFound().build());
        }

        @Operation(summary = "Update user information", description = "Updates user information with the provided data")
        @ApiResponses(value = {
                        @ApiResponse(responseCode = "200", description = "User updated successfully", content = @Content(schema = @Schema(implementation = UserResponse.class))),
                        @ApiResponse(responseCode = "404", description = "User not found"),
                        @ApiResponse(responseCode = "400", description = "Invalid request data"),
                        @ApiResponse(responseCode = "403", description = "Access denied")
        })
        @PutMapping("/{userId}")
        @PreAuthorize("@authorizationService.canAccessUserProfile(#userId)")
        public ResponseEntity<UserResponse> updateUser(
                        @Parameter(description = "User ID", example = "123e4567-e89b-12d3-a456-426614174000") @PathVariable UUID userId,
                        @Valid @RequestBody UserUpdateRequest request) {

                log.info("Updating user with ID: {}", userId);

                return userService.findById(userId)
                                .map(user -> {
                                        userMapper.updateEntityFromRequest(request, user);
                                        User updatedUser = userService.updateUser(user);
                                        return ResponseEntity.ok(userMapper.toResponse(updatedUser));
                                })
                                .orElse(ResponseEntity.notFound().build());
        }

        @Operation(summary = "Delete user", description = "Soft deletes a user by deactivating their account")
        @ApiResponses(value = {
                        @ApiResponse(responseCode = "204", description = "User deleted successfully"),
                        @ApiResponse(responseCode = "404", description = "User not found"),
                        @ApiResponse(responseCode = "403", description = "Access denied - Admin role required")
        })
        @DeleteMapping("/{userId}")
        @PreAuthorize("hasRole('ADMIN')")
        public ResponseEntity<Void> deleteUser(
                        @Parameter(description = "User ID", example = "123e4567-e89b-12d3-a456-426614174000") @PathVariable UUID userId) {

                log.info("Deleting user with ID: {}", userId);

                if (!userService.existsActiveUser(userId)) {
                        return ResponseEntity.notFound().build();
                }

                userService.deleteUser(userId);
                return ResponseEntity.noContent().build();
        }

        @Operation(summary = "Get all users", description = "Retrieves all users with pagination and optional role filtering")
        @ApiResponses(value = {
                        @ApiResponse(responseCode = "200", description = "Users retrieved successfully"),
                        @ApiResponse(responseCode = "403", description = "Access denied - Admin role required")
        })
        @GetMapping
        @PreAuthorize("hasRole('ADMIN')")
        public ResponseEntity<Page<UserResponse>> getAllUsers(
                        @Parameter(description = "Role filter") @RequestParam(required = false) UserRole role,
                        @Parameter(description = "Page number (0-based)") @RequestParam(defaultValue = "0") int page,
                        @Parameter(description = "Page size") @RequestParam(defaultValue = "20") int size,
                        @Parameter(description = "Sort field") @RequestParam(defaultValue = "createdAt") String sortBy,
                        @Parameter(description = "Sort direction") @RequestParam(defaultValue = "desc") String sortDir) {

                log.debug("Getting all users - page: {}, size: {}, role: {}", page, size, role);

                Sort sort = Sort.by(Sort.Direction.fromString(sortDir), sortBy);
                Pageable pageable = PageRequest.of(page, size, sort);

                Page<User> users = role != null
                                ? userService.getUsersByRole(role, pageable)
                                : userService.getAllUsers(pageable);

                Page<UserResponse> response = users.map(userMapper::toResponse);
                return ResponseEntity.ok(response);
        }

        @Operation(summary = "Search users", description = "Search users by name or email with optional role filtering")
        @ApiResponses(value = {
                        @ApiResponse(responseCode = "200", description = "Search completed successfully"),
                        @ApiResponse(responseCode = "403", description = "Access denied - Admin role required")
        })
        @GetMapping("/search")
        @PreAuthorize("hasRole('ADMIN')")
        public ResponseEntity<Page<UserResponse>> searchUsers(
                        @Parameter(description = "Search term") @RequestParam String q,
                        @Parameter(description = "Role filter") @RequestParam(required = false) UserRole role,
                        @Parameter(description = "Page number (0-based)") @RequestParam(defaultValue = "0") int page,
                        @Parameter(description = "Page size") @RequestParam(defaultValue = "20") int size) {

                log.debug("Searching users with term: {}, role: {}", q, role);

                Pageable pageable = PageRequest.of(page, size, Sort.by("name").ascending());

                Page<User> users = role != null
                                ? userService.searchUsersByRole(q, role, pageable)
                                : userService.searchUsers(q, pageable);

                Page<UserResponse> response = users.map(userMapper::toResponse);
                return ResponseEntity.ok(response);
        }

        @Operation(summary = "Activate user", description = "Activates a deactivated user account")
        @ApiResponses(value = {
                        @ApiResponse(responseCode = "200", description = "User activated successfully"),
                        @ApiResponse(responseCode = "404", description = "User not found"),
                        @ApiResponse(responseCode = "403", description = "Access denied - Admin role required")
        })
        @PostMapping("/{userId}/activate")
        @PreAuthorize("hasRole('ADMIN')")
        public ResponseEntity<Void> activateUser(
                        @Parameter(description = "User ID", example = "123e4567-e89b-12d3-a456-426614174000") @PathVariable UUID userId) {

                log.info("Activating user with ID: {}", userId);

                if (!userService.findById(userId).isPresent()) {
                        return ResponseEntity.notFound().build();
                }

                userService.activateUser(userId);
                return ResponseEntity.ok().build();
        }

        @Operation(summary = "Deactivate user", description = "Deactivates an active user account")
        @ApiResponses(value = {
                        @ApiResponse(responseCode = "200", description = "User deactivated successfully"),
                        @ApiResponse(responseCode = "404", description = "User not found"),
                        @ApiResponse(responseCode = "403", description = "Access denied - Admin role required")
        })
        @PostMapping("/{userId}/deactivate")
        @PreAuthorize("hasRole('ADMIN')")
        public ResponseEntity<Void> deactivateUser(
                        @Parameter(description = "User ID", example = "123e4567-e89b-12d3-a456-426614174000") @PathVariable UUID userId) {

                log.info("Deactivating user with ID: {}", userId);

                if (!userService.findById(userId).isPresent()) {
                        return ResponseEntity.notFound().build();
                }

                userService.deactivateUser(userId);
                return ResponseEntity.ok().build();
        }

        @Operation(summary = "Get user statistics", description = "Retrieves user statistics by role and status")
        @ApiResponses(value = {
                        @ApiResponse(responseCode = "200", description = "Statistics retrieved successfully"),
                        @ApiResponse(responseCode = "403", description = "Access denied - Admin role required")
        })
        @GetMapping("/statistics")
        @PreAuthorize("hasRole('ADMIN')")
        public ResponseEntity<Map<String, Object>> getUserStatistics() {
                log.debug("Getting user statistics");

                long totalPatients = userService.getUserCountByRole(UserRole.PATIENT);
                long totalProviders = userService.getUserCountByRole(UserRole.PROVIDER);
                long totalAdmins = userService.getUserCountByRole(UserRole.ADMIN);
                long totalActive = userService.getTotalActiveUserCount();

                List<User> recentUsers = userService.getRecentlyRegisteredUsers();
                List<User> incompleteProfiles = userService.getUsersWithIncompleteProfiles();

                Map<String, Object> statistics = Map.of(
                                "totalPatients", totalPatients,
                                "totalProviders", totalProviders,
                                "totalAdmins", totalAdmins,
                                "totalActiveUsers", totalActive,
                                "recentRegistrations", recentUsers.size(),
                                "incompleteProfiles", incompleteProfiles.size());

                return ResponseEntity.ok(statistics);
        }

        @GetMapping("/stats/patients/active-count")
        @PreAuthorize("permitAll()")
        @Operation(summary = "Active patients count")
        public ResponseEntity<Long> getActivePatientsCount() {
                long totalPatients = userService.getUserCountByRole(UserRole.PATIENT);
                return ResponseEntity.ok(totalPatients);
        }

        @Operation(summary = "Get recently registered users", description = "Retrieves users registered in the last 30 days")
        @ApiResponses(value = {
                        @ApiResponse(responseCode = "200", description = "Recent users retrieved successfully"),
                        @ApiResponse(responseCode = "403", description = "Access denied - Admin role required")
        })
        @GetMapping("/recent")
        @PreAuthorize("hasRole('ADMIN')")
        public ResponseEntity<List<UserResponse>> getRecentUsers() {
                log.debug("Getting recently registered users");

                List<User> recentUsers = userService.getRecentlyRegisteredUsers();
                List<UserResponse> response = userMapper.toResponseList(recentUsers);

                return ResponseEntity.ok(response);
        }

        @Operation(summary = "Get users with incomplete profiles", description = "Retrieves users who have incomplete profile information")
        @ApiResponses(value = {
                        @ApiResponse(responseCode = "200", description = "Users with incomplete profiles retrieved"),
                        @ApiResponse(responseCode = "403", description = "Access denied - Admin role required")
        })
        @GetMapping("/incomplete-profiles")
        @PreAuthorize("hasRole('ADMIN')")
        public ResponseEntity<List<UserResponse>> getUsersWithIncompleteProfiles() {
                log.debug("Getting users with incomplete profiles");

                List<User> incompleteUsers = userService.getUsersWithIncompleteProfiles();
                List<UserResponse> response = userMapper.toResponseList(incompleteUsers);

                return ResponseEntity.ok(response);
        }

        @Operation(summary = "Update FCM token", description = "Updates the device FCM token for push notifications")
        @PutMapping("/profile/fcm-token")
        @PreAuthorize("isAuthenticated()")
        public ResponseEntity<?> updateFcmToken(@AuthenticationPrincipal UserPrincipal principal,
                        @RequestBody Map<String, String> body) {
                return userService.findById(principal.getId())
                                .map(user -> {
                                        user.setFcmToken(body.get("fcmToken"));
                                        userService.updateUser(user);
                                        return ResponseEntity.ok().build();
                                }).orElse(ResponseEntity.status(HttpStatus.NOT_FOUND).build());
        }

        @Operation(summary = "Update notification preferences", description = "Enable/disable push and email notifications")
        @PutMapping("/profile/notification-preferences")
        @PreAuthorize("isAuthenticated()")
        public ResponseEntity<UserResponse> updateNotificationPreferences(
                        @AuthenticationPrincipal UserPrincipal principal,
                        @RequestBody Map<String, Boolean> body) {
                return userService.findById(principal.getId())
                                .map(user -> {
                                        if (body.containsKey("pushNotificationsEnabled")) {
                                                user.setPushNotificationsEnabled(Boolean.TRUE
                                                                .equals(body.get("pushNotificationsEnabled")));
                                        }
                                        if (body.containsKey("emailNotificationsEnabled")) {
                                                user.setEmailNotificationsEnabled(Boolean.TRUE
                                                                .equals(body.get("emailNotificationsEnabled")));
                                        }
                                        return ResponseEntity.ok(userMapper.toResponse(userService.updateUser(user)));
                                }).orElse(ResponseEntity.notFound().build());
        }

        @Operation(summary = "Batch activate users", description = "Activates multiple users in a single operation")
        @ApiResponses(value = {
                        @ApiResponse(responseCode = "200", description = "Users activated successfully"),
                        @ApiResponse(responseCode = "403", description = "Access denied - Admin role required")
        })
        @PostMapping("/batch/activate")
        @PreAuthorize("hasRole('ADMIN')")
        public ResponseEntity<Void> batchActivateUsers(
                        @RequestBody List<UUID> userIds) {

                log.info("Batch activating {} users", userIds.size());
                userService.batchActivateUsers(userIds);
                return ResponseEntity.ok().build();
        }

        @Operation(summary = "Batch deactivate users", description = "Deactivates multiple users in a single operation")
        @ApiResponses(value = {
                        @ApiResponse(responseCode = "200", description = "Users deactivated successfully"),
                        @ApiResponse(responseCode = "403", description = "Access denied - Admin role required")
        })
        @PostMapping("/batch/deactivate")
        @PreAuthorize("hasRole('ADMIN')")
        public ResponseEntity<Void> batchDeactivateUsers(
                        @RequestBody List<UUID> userIds) {

                log.info("Batch deactivating {} users", userIds.size());
                userService.batchDeactivateUsers(userIds);
                return ResponseEntity.ok().build();
        }
}
