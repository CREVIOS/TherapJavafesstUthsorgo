package com.uthsorgo.auth.dto;

import com.uthsorgo.user.enums.UserRole;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Data;

/**
 * Request DTO for user registration.
 * 
 * This DTO contains all the information required to register
 * a new user account in the system.
 * 
 * @author Uthsorgo Team
 */
@Data
@Schema(description = "Request object for user registration")
public class RegisterRequest {

    @NotBlank(message = "Email is required")
    @Email(message = "Email should be valid")
    @Size(max = 255, message = "Email must not exceed 255 characters")
    @Schema(description = "User's email address", example = "john.doe@example.com")
    private String email;

    @NotBlank(message = "Name is required")
    @Size(max = 255, message = "Name must not exceed 255 characters")
    @Schema(description = "User's full name", example = "John Doe")
    private String name;

    @NotBlank(message = "Password is required")
    @Size(min = 8, message = "Password must be at least 8 characters long")
    @Schema(description = "User's password", example = "securePassword123!")
    private String password;

    @NotBlank(message = "Password confirmation is required")
    @Schema(description = "Password confirmation", example = "securePassword123!")
    private String confirmPassword;

    @NotNull(message = "Role is required")
    @Schema(description = "User's role in the system", example = "PATIENT")
    private UserRole role;

    @Size(max = 20, message = "Phone number must not exceed 20 characters")
    @Schema(description = "User's phone number", example = "+1234567890")
    private String phone;

    /**
     * Validate that password and confirmPassword match.
     */
    public boolean isPasswordMatch() {
        return password != null && password.equals(confirmPassword);
    }
}
