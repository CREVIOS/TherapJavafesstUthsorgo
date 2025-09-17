package com.uthsorgo.provider.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * DTO for updating provider profile information.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Schema(description = "Request to update provider profile information")
public class UpdateProviderProfileRequest {

    @NotBlank(message = "Name is required")
    @Size(max = 255, message = "Name must not exceed 255 characters")
    @Schema(description = "Full name")
    private String name;

    @Size(max = 20, message = "Phone number must not exceed 20 characters")
    @Schema(description = "Phone number")
    private String phone;

    @NotBlank(message = "Specialization is required")
    @Size(max = 255, message = "Specialization must not exceed 255 characters")
    @Schema(description = "Medical specialization")
    private String specialization;

    @NotBlank(message = "License number is required")
    @Size(max = 100, message = "License number must not exceed 100 characters")
    @Schema(description = "License number")
    private String licenseNumber;

    @Size(max = 255, message = "Location must not exceed 255 characters")
    @Schema(description = "Location/Clinic")
    private String location;

    @Positive(message = "Experience years must be positive")
    @Schema(description = "Years of experience")
    private Integer experienceYears;

    @Schema(description = "Professional biography")
    private String bio;

    @Schema(description = "Official verification source URL (e.g., BMDC)")
    private String sourceUrl;
}
