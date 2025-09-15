package com.uthsorgo.provider.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotNull;
import lombok.Value;

import java.time.LocalDate;
import java.time.LocalTime;

@Value
@Schema(name = "ProviderUnavailableRequest", description = "Mark provider as unavailable for a date/time")
public class ProviderUnavailableRequest {

    @Schema(description = "Unavailable date", requiredMode = Schema.RequiredMode.REQUIRED)
    @NotNull
    LocalDate unavailableDate;

    @Schema(description = "Start time (null for all day)")
    LocalTime startTime;

    @Schema(description = "End time (null for all day)")
    LocalTime endTime;

    @Schema(description = "Reason - optional")
    String reason;
}
