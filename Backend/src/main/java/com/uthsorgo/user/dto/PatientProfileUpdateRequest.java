package com.uthsorgo.user.dto;

import com.uthsorgo.user.enums.BloodType;
import com.uthsorgo.user.enums.Gender;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Past;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.util.List;

/**
 * Request DTO for updating patient profile data.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Schema(description = "Request for updating patient profile information")
public class PatientProfileUpdateRequest {
    
    // Basic user fields
    @Size(min = 2, max = 100, message = "Name must be between 2 and 100 characters")
    @Schema(description = "Patient's full name", example = "John Doe")
    private String name;
    
    @Size(max = 20, message = "Phone number must not exceed 20 characters")
    @Schema(description = "Patient's phone number", example = "+1234567890")
    private String phone;
    
    // Patient-specific fields
    @Past(message = "Date of birth must be in the past")
    @Schema(description = "Patient's date of birth", example = "1990-01-15")
    private LocalDate dateOfBirth;
    
    @Schema(description = "Patient's gender", example = "FEMALE")
    private Gender gender;
    
    @Schema(description = "Patient's blood type", example = "B+")
    private BloodType bloodType;
    
    @Schema(description = "List of patient's allergies", example = "[\"Penicillin\", \"Latex\"]")
    private List<String> allergies;
    
    // Additional fields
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
    
    // Complex fields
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
        @Size(max = 100, message = "Emergency contact name must not exceed 100 characters")
        private String name;
        
        @Email(message = "Must be a valid email address")
        private String email;
        
        @Size(max = 20, message = "Emergency phone must not exceed 20 characters")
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
