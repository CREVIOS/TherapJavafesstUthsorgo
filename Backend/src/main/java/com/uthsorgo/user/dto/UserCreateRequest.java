package com.uthsorgo.user.dto;

import com.uthsorgo.user.enums.UserRole;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Data;

/**
 * Request DTO for creating a new user.
 * 
 * This DTO contains the basic information required to create any type of user.
 * Specific user types (Patient, Provider, Admin) may have additional fields
 * handled by their respective DTOs.
 * 
 * @author Uthsorgo Team
 */
@Data
@Schema(description = "Request object for creating a new user")
public class UserCreateRequest {

    @NotBlank(message = "Email is required")
    @Email(message = "Email should be valid")
    @Size(max = 255, message = "Email must not exceed 255 characters")
    @Schema(description = "User's email address", example = "john.doe@example.com")
    private String email;

    @NotBlank(message = "Name is required")
    @Size(max = 255, message = "Name must not exceed 255 characters")
    @Schema(description = "User's full name", example = "John Doe")
    private String name;

    @NotNull(message = "Role is required")
    @Schema(description = "User's role in the system", example = "PATIENT")
    private UserRole role;

    @Size(max = 20, message = "Phone number must not exceed 20 characters")
    @Schema(description = "User's phone number", example = "+1234567890")
    private String phone;
}
