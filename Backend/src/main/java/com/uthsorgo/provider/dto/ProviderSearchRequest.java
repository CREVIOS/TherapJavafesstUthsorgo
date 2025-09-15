package com.uthsorgo.provider.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.Min;
import lombok.Value;

@Value
@Schema(name = "ProviderSearchRequest", description = "Search filters for providers")
public class ProviderSearchRequest {
    @Schema(description = "Search term for name/specialization/location")
    String q;

    @Schema(description = "Filter by specialization")
    String specialization;

    @Schema(description = "Filter by location")
    String location;

    @Schema(description = "Minimum years of experience")
    @Min(0)
    Integer minExperience;

    @Schema(description = "Page number (0-based)")
    @Min(0)
    Integer page;

    @Schema(description = "Page size")
    @Min(1)
    Integer size;
}
