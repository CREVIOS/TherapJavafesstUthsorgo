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
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import com.uthsorgo.security.UserPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.jdbc.core.JdbcTemplate;

import java.io.IOException;
import java.io.InputStream;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import software.amazon.awssdk.auth.credentials.AwsBasicCredentials;
import software.amazon.awssdk.auth.credentials.StaticCredentialsProvider;
import software.amazon.awssdk.regions.Region;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.S3Configuration;
import software.amazon.awssdk.services.s3.model.PutObjectRequest;
import software.amazon.awssdk.services.s3.model.GetObjectRequest;
import java.net.URI;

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
        private final JdbcTemplate jdbcTemplate;

        @Value("${uthsorgo.supabase.url}")
        private String supabaseUrl;

        @Value("${uthsorgo.amazonS3.profile-bucket}")
        private String s3ProfileBucket;

        @Value("${uthsorgo.amazonS3.access-key}")
        private String s3AccessKey;

        @Value("${uthsorgo.amazonS3.secret-key}")
        private String s3SecretKey;

        @Value("${uthsorgo.amazonS3.region}")
        private String s3Region;

        @Value("${uthsorgo.backend.public-base-url}")
        private String backendPublicBaseUrl;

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
                        @Valid @org.springframework.web.bind.annotation.RequestBody UserCreateRequest request) {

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
                        @Valid @org.springframework.web.bind.annotation.RequestBody UserUpdateRequest request) {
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
                        @Valid @org.springframework.web.bind.annotation.RequestBody UserUpdateRequest request) {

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
                        @org.springframework.web.bind.annotation.RequestBody Map<String, String> body) {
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
                        @org.springframework.web.bind.annotation.RequestBody Map<String, Boolean> body) {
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
                        @org.springframework.web.bind.annotation.RequestBody List<UUID> userIds) {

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
                        @org.springframework.web.bind.annotation.RequestBody List<UUID> userIds) {

                log.info("Batch deactivating {} users", userIds.size());
                userService.batchDeactivateUsers(userIds);
                return ResponseEntity.ok().build();
        }

        @Operation(summary = "Set current user's profile image URL", description = "Directly sets or clears the authenticated user's profile_url column")
        @ApiResponses(value = {
                        @ApiResponse(responseCode = "200", description = "Profile URL updated", content = @Content(schema = @Schema(implementation = UserResponse.class))),
                        @ApiResponse(responseCode = "404", description = "User not found"),
                        @ApiResponse(responseCode = "403", description = "Access denied")
        })
        @PutMapping("/profile/image/url")
        @PreAuthorize("isAuthenticated()")
        public ResponseEntity<UserResponse> setOwnProfileImageUrl(
                        @AuthenticationPrincipal UserPrincipal principal,
                        @org.springframework.web.bind.annotation.RequestBody Map<String, String> body) {
                String url = body != null ? (body.getOrDefault("profileUrl", body.get("profile_url"))) : null;
                return userService.findById(principal.getId())
                                .map(user -> {
                                        user.setProfileUrl((url != null && !url.isBlank()) ? url : null);
                                        User updated = userService.updateUser(user);
                                        return ResponseEntity.ok(userMapper.toResponse(updated));
                                })
                                .orElse(ResponseEntity.notFound().build());
        }

        @Operation(summary = "Clear current user's profile image URL", description = "Clears the authenticated user's profile_url column")
        @ApiResponses(value = {
                        @ApiResponse(responseCode = "204", description = "Profile URL cleared"),
                        @ApiResponse(responseCode = "404", description = "User not found"),
                        @ApiResponse(responseCode = "403", description = "Access denied")
        })
        @DeleteMapping("/profile/image/url")
        @PreAuthorize("isAuthenticated()")
        public ResponseEntity<Void> clearOwnProfileImageUrl(@AuthenticationPrincipal UserPrincipal principal) {
			java.util.Optional<User> maybeUser = userService.findById(principal.getId());
			if (maybeUser.isEmpty()) {
				return ResponseEntity.status(HttpStatus.NOT_FOUND).build();
			}
			User user = maybeUser.get();
			user.setProfileUrl(null);
			userService.updateUser(user);
			return ResponseEntity.noContent().build();
        }

        @Operation(summary = "Set a user's profile image URL by ID", description = "Admin endpoint to set or clear users.profile_url for any user")
        @ApiResponses(value = {
                        @ApiResponse(responseCode = "200", description = "Profile URL updated", content = @Content(schema = @Schema(implementation = UserResponse.class))),
                        @ApiResponse(responseCode = "404", description = "User not found"),
                        @ApiResponse(responseCode = "403", description = "Access denied - Admin role required")
        })
        @PutMapping("/{userId}/profile/image/url")
        @PreAuthorize("hasRole('ADMIN')")
        public ResponseEntity<UserResponse> setUserProfileImageUrl(
                        @PathVariable UUID userId,
                        @org.springframework.web.bind.annotation.RequestBody Map<String, String> body) {
                String url = body != null ? (body.getOrDefault("profileUrl", body.get("profile_url"))) : null;
                return userService.findById(userId)
                                .map(user -> {
                                        user.setProfileUrl((url != null && !url.isBlank()) ? url : null);
                                        User updated = userService.updateUser(user);
                                        return ResponseEntity.ok(userMapper.toResponse(updated));
                                })
                                .orElse(ResponseEntity.notFound().build());
        }

        @Operation(summary = "Clear a user's profile image URL by ID", description = "Admin endpoint to clear users.profile_url for any user")
        @ApiResponses(value = {
                        @ApiResponse(responseCode = "204", description = "Profile URL cleared"),
                        @ApiResponse(responseCode = "404", description = "User not found"),
                        @ApiResponse(responseCode = "403", description = "Access denied - Admin role required")
        })
        @DeleteMapping("/{userId}/profile/image/url")
        @PreAuthorize("hasRole('ADMIN')")
        public ResponseEntity<Void> clearUserProfileImageUrl(@PathVariable UUID userId) {
			java.util.Optional<User> maybeUser = userService.findById(userId);
			if (maybeUser.isEmpty()) {
				return ResponseEntity.status(HttpStatus.NOT_FOUND).build();
			}
			User user = maybeUser.get();
			user.setProfileUrl(null);
			userService.updateUser(user);
			return ResponseEntity.noContent().build();
        }

        @Operation(summary = "Upload profile image", description = "Uploads a profile image for the authenticated user")
        @ApiResponses(value = {
                        @ApiResponse(responseCode = "200", description = "Profile image uploaded successfully", content = @Content(schema = @Schema(implementation = UserResponse.class))),
                        @ApiResponse(responseCode = "400", description = "Invalid file or file too large"),
                        @ApiResponse(responseCode = "404", description = "User not found"),
                        @ApiResponse(responseCode = "415", description = "Unsupported media type")
        })
        @PostMapping(value = "/profile/image", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
        @PreAuthorize("isAuthenticated()")
        public ResponseEntity<UserResponse> uploadProfileImage(
                        @AuthenticationPrincipal UserPrincipal principal,
                        @RequestPart("file") MultipartFile file) {

                try {
                        // Validate file
                        if (file.isEmpty()) {
                                return ResponseEntity.badRequest().build();
                        }

                        // Check file size (max 5MB for profile images)
                        if (file.getSize() > 5 * 1024 * 1024) {
                                return ResponseEntity.status(HttpStatus.PAYLOAD_TOO_LARGE).build();
                        }

                        // Validate file type - only images
                        String contentType = file.getContentType();
                        if (contentType == null || !contentType.startsWith("image/")) {
                                return ResponseEntity.status(HttpStatus.UNSUPPORTED_MEDIA_TYPE).build();
                        }

                        // Generate unique filename
                        String originalFilename = file.getOriginalFilename();
                        String fileExtension = originalFilename != null && originalFilename.contains(".")
                                        ? originalFilename.substring(originalFilename.lastIndexOf("."))
                                        : "";
                        String filename = "profile_" + principal.getId() + "_" + UUID.randomUUID().toString() + fileExtension;

                        // Calculate file hash from stream without saving locally
                        String checksum;
                        try (var inputForHash = file.getInputStream()) {
                                checksum = calculateSHA256(inputForHash);
                        }

                        // Upload to Supabase S3-compatible storage
                        String storagePath = "profiles/" + filename;
                        try (var input = file.getInputStream()) {
                                S3Client s3 = buildS3Client();
                                PutObjectRequest put = PutObjectRequest.builder()
                                                .bucket(s3ProfileBucket)
                                                .key(storagePath)
                                                .contentType(file.getContentType())
                                                .build();
                                s3.putObject(put, software.amazon.awssdk.core.sync.RequestBody.fromInputStream(input, file.getSize()));
                        }

                        // Public URL to Supabase Storage bucket
                        String fileUrl = supabaseUrl + "/storage/v1/object/public/" + s3ProfileBucket + "/" + storagePath;

                        // Update user profile with new image URL and metadata
                        return userService.findById(principal.getId())
                                        .map(user -> {
                                                user.setProfileUrl(fileUrl);
                                                User updated = userService.updateUser(user);
                                                
                                                // Store additional metadata in database (similar to patient_reports pattern)
                                                storeProfileImageMetadata(principal.getId(), originalFilename, fileUrl, 
                                                        file.getContentType(), file.getSize(), checksum, storagePath);
                                                
                                                return ResponseEntity.ok(userMapper.toResponse(updated));
                                        })
                                        .orElse(ResponseEntity.notFound().build());

                } catch (IOException e) {
                        log.error("Error uploading profile image for user {}: {}", principal.getId(), e.getMessage());
                        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
                }
        }

        @Operation(summary = "Get profile image URL by user ID", description = "Returns the stored profile image URL for the specified user")
        @ApiResponses(value = {
                        @ApiResponse(responseCode = "200", description = "Profile URL retrieved successfully"),
                        @ApiResponse(responseCode = "404", description = "User or profile URL not found"),
                        @ApiResponse(responseCode = "403", description = "Access denied")
        })
        @GetMapping("/{userId}/profile/image/url")
        @PreAuthorize("permitAll()")
        public ResponseEntity<Map<String, String>> getProfileImageUrlByUserId(@PathVariable UUID userId) {
                try {
                        String sql = "SELECT profile_url FROM users WHERE id = ? AND is_active = true";
                        String profileUrl;
                        try {
                                profileUrl = jdbcTemplate.queryForObject(sql, String.class, userId);
                        } catch (Exception ex) {
                                return ResponseEntity.notFound().build();
                        }

                        if (profileUrl == null || profileUrl.isBlank()) {
                                return ResponseEntity.notFound().build();
                        }

                        return ResponseEntity.ok(Map.of("profile_url", profileUrl));
                } catch (Exception e) {
                        log.error("Error fetching profile image URL for user {}: {}", userId, e.getMessage());
                        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
                }
        }

        @Operation(summary = "Download profile image file", description = "Downloads the profile image file for the authenticated user")
        @ApiResponses(value = {
                        @ApiResponse(responseCode = "200", description = "Profile image downloaded successfully"),
                        @ApiResponse(responseCode = "404", description = "Profile image not found"),
                        @ApiResponse(responseCode = "403", description = "Access denied")
        })
        @GetMapping("/profile/image")
        @PreAuthorize("isAuthenticated()")
        public ResponseEntity<?> downloadProfileImage(@AuthenticationPrincipal UserPrincipal principal) {
                try {
                        // Get user's profile URL from database
                        String sql = "SELECT profile_url FROM users WHERE id = ?";
                        String profileUrl;
                        try {
                                profileUrl = jdbcTemplate.queryForObject(sql, String.class, principal.getId());
                        } catch (Exception ex) {
                                return ResponseEntity.notFound().build();
                        }

                        if (profileUrl == null || profileUrl.isBlank()) {
                                return ResponseEntity.notFound().build();
                        }

                        // Extract filename from profile URL
                        String filename = profileUrl.substring(profileUrl.lastIndexOf('/') + 1);
                        String storagePath = "profiles/" + filename;

                        // Stream file from Supabase S3
                        S3Client s3 = buildS3Client();
                        GetObjectRequest get = GetObjectRequest
                                        .builder()
                                        .bucket(s3ProfileBucket)
                                        .key(storagePath)
                                        .build();
                        byte[] bytes = s3.getObjectAsBytes(get).asByteArray();

                        // Determine content type
                        String contentType = "image/jpeg"; // Default to JPEG
                        if (filename.toLowerCase().endsWith(".png")) {
                                contentType = "image/png";
                        } else if (filename.toLowerCase().endsWith(".gif")) {
                                contentType = "image/gif";
                        } else if (filename.toLowerCase().endsWith(".webp")) {
                                contentType = "image/webp";
                        }

                        return ResponseEntity.ok()
                                        .header("Content-Disposition", "inline; filename=\"" + filename + "\"")
                                        .header("Content-Type", contentType)
                                        .body(bytes);
                } catch (Exception e) {
                        log.error("Error downloading profile image for user {}: {}", principal.getId(), e.getMessage());
                        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
                }
        }

        @Operation(summary = "Get profile image metadata", description = "Gets profile image metadata for the authenticated user")
        @ApiResponses(value = {
                        @ApiResponse(responseCode = "200", description = "Profile image metadata retrieved successfully"),
                        @ApiResponse(responseCode = "404", description = "Profile image not found"),
                        @ApiResponse(responseCode = "403", description = "Access denied")
        })
        @GetMapping("/profile/image/metadata")
        @PreAuthorize("isAuthenticated()")
        public ResponseEntity<?> getProfileImageMetadata(@AuthenticationPrincipal UserPrincipal principal) {
                try {
                        String sql = "SELECT profile_url, updated_at FROM users WHERE id = ?";
                        Map<String, Object> result = jdbcTemplate.queryForMap(sql, principal.getId());
                        
                        if (result.get("profile_url") == null) {
                                return ResponseEntity.notFound().build();
                        }
                        
                        return ResponseEntity.ok(result);
                } catch (Exception e) {
                        log.error("Error fetching profile image metadata for user {}: {}", principal.getId(), e.getMessage());
                        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
                }
        }

        @Operation(summary = "Get profile image by user ID", description = "Gets profile image for a specific user by ID")
        @ApiResponses(value = {
                        @ApiResponse(responseCode = "200", description = "Profile image retrieved successfully"),
                        @ApiResponse(responseCode = "404", description = "User or profile image not found"),
                        @ApiResponse(responseCode = "403", description = "Access denied")
        })
        @GetMapping("/{userId}/profile/image")
        @PreAuthorize("permitAll()")
        public ResponseEntity<?> getProfileImageByUserId(@PathVariable UUID userId) {
                try {
                        // Get user's profile URL from database
                        String sql = "SELECT profile_url FROM users WHERE id = ? AND is_active = true";
                        String profileUrl;
                        try {
                                profileUrl = jdbcTemplate.queryForObject(sql, String.class, userId);
                        } catch (Exception ex) {
                                return ResponseEntity.notFound().build();
                        }

                        if (profileUrl == null || profileUrl.isBlank()) {
                                return ResponseEntity.notFound().build();
                        }

                        // Extract filename from profile URL
                        String filename = profileUrl.substring(profileUrl.lastIndexOf('/') + 1);
                        String storagePath = "profiles/" + filename;

                        // Stream file from Supabase S3
                        S3Client s3 = buildS3Client();
                        GetObjectRequest get = GetObjectRequest
                                        .builder()
                                        .bucket(s3ProfileBucket)
                                        .key(storagePath)
                                        .build();
                        byte[] bytes = s3.getObjectAsBytes(get).asByteArray();

                        // Determine content type
                        String contentType = "image/jpeg"; // Default to JPEG
                        if (filename.toLowerCase().endsWith(".png")) {
                                contentType = "image/png";
                        } else if (filename.toLowerCase().endsWith(".gif")) {
                                contentType = "image/gif";
                        } else if (filename.toLowerCase().endsWith(".webp")) {
                                contentType = "image/webp";
                        }

                        return ResponseEntity.ok()
                                        .header("Content-Disposition", "inline; filename=\"" + filename + "\"")
                                        .header("Content-Type", contentType)
                                        .body(bytes);
                } catch (Exception e) {
                        log.error("Error downloading profile image for user {}: {}", userId, e.getMessage());
                        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
                }
        }

        @Operation(summary = "Download profile image file by filename", description = "Downloads profile image file by filename with optional signature verification")
        @ApiResponses(value = {
                        @ApiResponse(responseCode = "200", description = "Profile image downloaded successfully"),
                        @ApiResponse(responseCode = "404", description = "Profile image not found"),
                        @ApiResponse(responseCode = "403", description = "Access denied or invalid signature")
        })
        @GetMapping("/profile/image/file/{filename}")
        @PreAuthorize("permitAll()")
        public ResponseEntity<?> downloadProfileImageFile(
                        @PathVariable String filename,
                        @RequestParam(value = "userId", required = false) UUID userId,
                        @RequestParam(value = "exp", required = false) Long exp,
                        @RequestParam(value = "sig", required = false) String sig) {
                try {
                        // If signature is provided, verify it
                        if (exp != null && sig != null && userId != null) {
                                if (!verifyProfileImageSignature(userId, filename, exp, sig)) {
                                        return ResponseEntity.status(HttpStatus.FORBIDDEN).body("Access denied");
                                }
                                if (Instant.now().getEpochSecond() > exp) {
                                        return ResponseEntity.status(HttpStatus.FORBIDDEN).body("Link expired");
                                }
                        }

                        // Stream file from Supabase S3
                        String storagePath = "profiles/" + filename;
                        S3Client s3 = buildS3Client();
                        GetObjectRequest get = GetObjectRequest
                                        .builder()
                                        .bucket(s3ProfileBucket)
                                        .key(storagePath)
                                        .build();
                        byte[] bytes = s3.getObjectAsBytes(get).asByteArray();

                        // Determine content type
                        String contentType = "image/jpeg"; // Default to JPEG
                        if (filename.toLowerCase().endsWith(".png")) {
                                contentType = "image/png";
                        } else if (filename.toLowerCase().endsWith(".gif")) {
                                contentType = "image/gif";
                        } else if (filename.toLowerCase().endsWith(".webp")) {
                                contentType = "image/webp";
                        }

                        return ResponseEntity.ok()
                                        .header("Content-Disposition", "inline; filename=\"" + filename + "\"")
                                        .header("Content-Type", contentType)
                                        .body(bytes);
                } catch (Exception e) {
                        log.error("Error downloading profile image file {}: {}", filename, e.getMessage());
                        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
                }
        }

        @Operation(summary = "Create signed URL for profile image", description = "Creates a signed URL to download profile image")
        @ApiResponses(value = {
                        @ApiResponse(responseCode = "200", description = "Signed URL created successfully"),
                        @ApiResponse(responseCode = "404", description = "Profile image not found"),
                        @ApiResponse(responseCode = "403", description = "Access denied")
        })
        @GetMapping("/profile/image/signed-url")
        @PreAuthorize("isAuthenticated()")
        public ResponseEntity<?> createProfileImageSignedUrl(@AuthenticationPrincipal UserPrincipal principal) {
                try {
                        // Get user's profile URL from database
                        String sql = "SELECT profile_url FROM users WHERE id = ?";
                        String profileUrl;
                        try {
                                profileUrl = jdbcTemplate.queryForObject(sql, String.class, principal.getId());
                        } catch (Exception ex) {
                                return ResponseEntity.notFound().build();
                        }

                        if (profileUrl == null || profileUrl.isBlank()) {
                                return ResponseEntity.notFound().build();
                        }

                        // Extract filename from profile URL
                        String filename = profileUrl.substring(profileUrl.lastIndexOf('/') + 1);
                        long exp = Instant.now().getEpochSecond() + 300; // 5 minutes
                        String sig = generateProfileImageSignature(principal.getId(), filename, exp);
                        String urlPath = "/api/v1/users/profile/image/file/" + filename + "?userId=" + principal.getId() + "&exp=" + exp + "&sig=" + sig;
                        
                        return ResponseEntity.ok(Map.of("urlPath", urlPath, "expiresAt", Instant.ofEpochSecond(exp)));
                } catch (Exception e) {
                        log.error("Error creating signed URL for profile image for user {}: {}", principal.getId(), e.getMessage());
                        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
                }
        }

        @Operation(summary = "List users with profile images", description = "Lists all users who have profile images")
        @ApiResponses(value = {
                        @ApiResponse(responseCode = "200", description = "Users with profile images retrieved successfully"),
                        @ApiResponse(responseCode = "403", description = "Access denied - Admin role required")
        })
        @GetMapping("/profile/images")
        @PreAuthorize("hasRole('ADMIN')")
        public ResponseEntity<List<Map<String, Object>>> getUsersWithProfileImages() {
                try {
                        String sql = "SELECT id, name, email, profile_url, updated_at FROM users " +
                                        "WHERE profile_url IS NOT NULL AND profile_url != '' AND is_active = true " +
                                        "ORDER BY updated_at DESC";
                        
                        List<Map<String, Object>> users = jdbcTemplate.queryForList(sql);
                        
                        return ResponseEntity.ok(users);
                } catch (Exception e) {
                        log.error("Error fetching users with profile images: {}", e.getMessage());
                        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
                }
        }

        /**
         * Build S3 client for Supabase storage
         */
        private S3Client buildS3Client() {
                AwsBasicCredentials credentials = AwsBasicCredentials.create(s3AccessKey, s3SecretKey);
                return S3Client.builder()
                                .credentialsProvider(StaticCredentialsProvider.create(credentials))
                                .region(Region.of(s3Region))
                                .endpointOverride(URI.create(supabaseUrl + "/storage/v1/s3"))
                                .forcePathStyle(true)
                                .serviceConfiguration(S3Configuration.builder()
                                                .pathStyleAccessEnabled(true)
                                                .build())
                                .build();
        }

        /**
         * Calculate SHA256 checksum for input stream
         */
        private String calculateSHA256(InputStream inputStream) throws IOException {
                try {
                        MessageDigest digest = MessageDigest.getInstance("SHA-256");
                        byte[] buffer = new byte[8192];
                        int bytesRead;
                        while ((bytesRead = inputStream.read(buffer)) != -1) {
                                digest.update(buffer, 0, bytesRead);
                        }
                        byte[] hash = digest.digest();
                        StringBuilder hexString = new StringBuilder();
                        for (byte b : hash) {
                                String hex = Integer.toHexString(0xff & b);
                                if (hex.length() == 1) {
                                        hexString.append('0');
                                }
                                hexString.append(hex);
                        }
                        return hexString.toString();
                } catch (NoSuchAlgorithmException e) {
                        throw new IOException("SHA-256 algorithm not available", e);
                } finally {
                        try {
                                inputStream.close();
                        } catch (IOException ignore) {
                        }
                }
        }

        /**
         * Store profile image metadata in database (similar to patient_reports pattern)
         */
        private void storeProfileImageMetadata(UUID userId, String originalFilename, String fileUrl, 
                        String contentType, long fileSize, String checksum, String storagePath) {
                try {
                        // Update users table with profile image metadata
                        String sql = "UPDATE users SET profile_url = ?, updated_at = NOW() WHERE id = ?";
                        jdbcTemplate.update(sql, fileUrl, userId);
                        
                        log.info("Profile image metadata stored for user {}: {}", userId, originalFilename);
                } catch (Exception e) {
                        log.error("Error storing profile image metadata for user {}: {}", userId, e.getMessage());
                }
        }

        /**
         * Generate signature for profile image access
         */
        private String generateProfileImageSignature(UUID userId, String filename, long exp) throws Exception {
                String data = userId.toString() + ":" + filename + ":" + exp;
                javax.crypto.Mac mac = javax.crypto.Mac.getInstance("HmacSHA256");
                mac.init(new javax.crypto.spec.SecretKeySpec(s3SecretKey.getBytes(java.nio.charset.StandardCharsets.UTF_8), "HmacSHA256"));
                byte[] raw = mac.doFinal(data.getBytes(java.nio.charset.StandardCharsets.UTF_8));
                return bytesToHex(raw);
        }

        /**
         * Verify signature for profile image access
         */
        private boolean verifyProfileImageSignature(UUID userId, String filename, long exp, String sig) {
                try {
                        String expected = generateProfileImageSignature(userId, filename, exp);
                        return constantTimeEquals(expected, sig);
                } catch (Exception e) {
                        return false;
                }
        }

        /**
         * Convert bytes to hex string
         */
        private String bytesToHex(byte[] bytes) {
                StringBuilder result = new StringBuilder();
                for (byte b : bytes) {
                        result.append(String.format("%02x", b));
                }
                return result.toString();
        }

        /**
         * Constant time string comparison to prevent timing attacks
         */
        private boolean constantTimeEquals(String a, String b) {
                if (a.length() != b.length()) {
                        return false;
                }
                int result = 0;
                for (int i = 0; i < a.length(); i++) {
                        result |= a.charAt(i) ^ b.charAt(i);
                }
                return result == 0;
        }
}
