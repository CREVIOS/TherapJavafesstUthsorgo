package com.uthsorgo.user.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Size;
import lombok.Data;

/**
 * Request DTO for updating user information.
 * 
 * This DTO contains updatable user fields. All fields are optional
 * and only non-null values will be updated.
 * 
 * @author Uthsorgo Team
 */
@Data
@Schema(description = "Request object for updating user information")
public class UserUpdateRequest {

    @Email(message = "Email should be valid")
    @Size(max = 255, message = "Email must not exceed 255 characters")
    @Schema(description = "User's email address", example = "john.doe@example.com")
    private String email;

    @Size(max = 255, message = "Name must not exceed 255 characters")
    @Schema(description = "User's full name", example = "John Doe")
    private String name;

    @Size(max = 20, message = "Phone number must not exceed 20 characters")
    @Schema(description = "User's phone number", example = "+1234567890")
    private String phone;

    @Schema(description = "Whether the user account should be active", example = "true")
    private Boolean isActive;
}
