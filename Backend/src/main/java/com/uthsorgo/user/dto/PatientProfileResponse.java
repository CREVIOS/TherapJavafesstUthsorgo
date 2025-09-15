package com.uthsorgo.user.dto;

import com.uthsorgo.user.enums.BloodType;
import com.uthsorgo.user.enums.Gender;
import com.uthsorgo.user.enums.UserRole;
import io.swagger.v3.oas.annotations.media.Schema;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.UUID;

/**
 * Response DTO for patient profile data.
 * This DTO extends the basic user data with patient-specific information.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Schema(description = "Patient profile response containing both user and patient-specific data")
public class PatientProfileResponse {
    
    // Base user information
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
    
    // Patient-specific information
    @Schema(description = "Patient's date of birth", example = "1990-01-15")
    private LocalDate dateOfBirth;
    
    @Schema(description = "Patient's age calculated from date of birth", example = "33")
    private Integer age;
    
    @Schema(description = "Patient's gender", example = "FEMALE")
    private Gender gender;
    
    @Schema(description = "Patient's blood type", example = "B+")
    private BloodType bloodType;
    
    @Schema(description = "List of patient's allergies", example = "[\"Penicillin\", \"Latex\"]")
    private List<String> allergies;
    
    // Additional fields from the database
    @Schema(description = "Patient's height in cm", example = "170")
    private Integer height;
    
    @Schema(description = "Patient's weight in kg", example = "68")
    private Integer weight;
    
    @Schema(description = "Patient's occupation", example = "Software Engineer")
    private String occupation;
    
    @Schema(description = "Patient's marital status", example = "Married")
    private String maritalStatus;
    
    @Schema(description = "Patient's address", example = "123 Main St, City")
    private String address;
    
    // Complex fields stored as JSON
    @Schema(description = "Emergency contact information")
    private EmergencyContact emergencyContact;
    
    @Schema(description = "Medical history information")
    private MedicalHistory medicalHistory;
    
    /**
     * Emergency contact information structure
     */
    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class EmergencyContact {
        private String name;
        private String email;
        private String phone;
    }
    
    /**
     * Medical history information structure
     */
    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class MedicalHistory {
        private List<String> surgeries;
        private List<String> conditions;
        private List<String> medications;
    }
}
