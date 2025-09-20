package com.uthsorgo.user.dto;

import com.uthsorgo.user.enums.UserRole;
import com.uthsorgo.user.enums.Gender;
import com.uthsorgo.user.enums.BloodType;
import io.swagger.v3.oas.annotations.media.Schema;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

/**
 * Response DTO for user data.
 * 
 * This DTO contains user information that is safe to expose in API responses.
 * Sensitive information like passwords are excluded.
 * Includes fields from specialized user types (Provider, Patient, Admin).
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
    private Boolean is_active;

    @Schema(description = "When the user account was created", example = "2023-12-01T10:30:00Z")
    private Instant created_at;

    @Schema(description = "Profile picture URL", example = "https://example.com/profile.jpg")
    private String profile_url;

    // Provider-specific fields
    @Schema(description = "Medical specialization (for providers)", example = "Cardiology")
    private String specialization;

    @Schema(description = "License number (for providers)", example = "MD123456")
    private String licenseNumber;

    @Schema(description = "Location/Clinic (for providers)", example = "City Hospital")
    private String location;

    @Schema(description = "Years of experience (for providers)", example = "5")
    private Integer experience_years;

    @Schema(description = "Whether provider is verified (for providers)", example = "true")
    private Boolean is_verified;

    @Schema(description = "Provider bio (for providers)", example = "Experienced cardiologist...")
    private String bio;

    // Patient-specific fields
    @Schema(description = "Date of birth (for patients)", example = "1990-01-01")
    private LocalDate date_of_birth;

    @Schema(description = "Gender (for patients)", example = "MALE")
    private Gender gender;

    @Schema(description = "Blood type (for patients)", example = "A_POSITIVE")
    private BloodType blood_type;

    @Schema(description = "List of allergies (for patients)", example = "[\"Penicillin\", \"Shellfish\"]")
    private List<String> allergies;

    @Schema(description = "Emergency contact info (for patients)", example = "{\"name\": \"Jane Doe\", \"phone\": \"+1234567890\"}")
    private String emergency_contact;

    @Schema(description = "Medical history (for patients)", example = "{\"conditions\": [\"Diabetes\"]}")
    private String medical_history;

    @Schema(description = "Height in cm (for patients)", example = "175")
    private Integer height;

    @Schema(description = "Weight in kg (for patients)", example = "70")
    private Integer weight;

    @Schema(description = "Occupation (for patients)", example = "Software Engineer")
    private String occupation;

    @Schema(description = "Marital status (for patients)", example = "Married")
    private String marital_status;

    @Schema(description = "Address (for patients)", example = "123 Main St, City, State")
    private String address;

    // Admin-specific fields
    @Schema(description = "Access level (for admins)", example = "SUPER")
    private String access_level;

    @Schema(description = "Department (for admins)", example = "IT")
    private String department;

    @Schema(description = "Permissions (for admins)", example = "{\"canDeleteUsers\": true}")
    private String permissions;

    // Notification preferences
    @Schema(description = "Push notifications enabled", example = "true")
    private Boolean push_notifications_enabled;

    @Schema(description = "Email notifications enabled", example = "true")
    private Boolean email_notifications_enabled;

}
