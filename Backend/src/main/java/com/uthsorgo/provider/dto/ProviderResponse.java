package com.uthsorgo.provider.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Builder;
import lombok.Value;

import java.util.UUID;

@Value
@Builder
@Schema(name = "ProviderResponse", description = "Provider profile summary")
public class ProviderResponse {

    @Schema(description = "Provider user ID")
    UUID id;

    @Schema(description = "Email address")
    String email;

    @Schema(description = "Full name")
    String name;

    @Schema(description = "Phone number")
    String phone;

    @Schema(description = "Medical specialization")
    String specialization;

    @Schema(description = "License number")
    String licenseNumber;

    @Schema(description = "Location/Clinic")
    String location;

    @Schema(description = "Years of experience")
    Integer experienceYears;

    @Schema(description = "Verification status")
    Boolean verified;

    @Schema(description = "Professional biography")
    String bio;

    @Schema(description = "Official verification source URL (e.g., BMDC)")
    String sourceUrl;
}
