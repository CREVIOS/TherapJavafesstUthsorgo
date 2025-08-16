package com.uthsorgo.user.dto;

import com.uthsorgo.user.enums.UserRole;
import io.swagger.v3.oas.annotations.media.Schema;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;
import java.util.UUID;

/**
 * Response DTO for user data.
 * 
 * This DTO contains user information that is safe to expose in API responses.
 * Sensitive information like passwords are excluded.
 * 
 * @author Uthsorgo Team
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Schema(description = "User response object containing user information")
public class UserResponse {

    @Schema(description = "User's unique identifier", example = "123e4567-e89b-12d3-a456-426614174000")
    private UUID id;

    @Schema(description = "User's email address", example = "john.doe@example.com")
    private String email;

    @Schema(description = "User's full name", example = "John Doe")
    private String name;

    @Schema(description = "User's role in the system", example = "PATIENT")
    private UserRole role;

    @Schema(description = "User's phone number", example = "+1234567890")
    private String phone;

    @Schema(description = "Whether the user account is active", example = "true")
    private Boolean isActive;

    @Schema(description = "When the user account was created", example = "2023-12-01T10:30:00Z")
    private Instant createdAt;

    @Schema(description = "When the user account was last updated", example = "2023-12-01T15:45:00Z")
    private Instant updatedAt;
}
