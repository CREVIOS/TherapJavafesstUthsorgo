package com.uthsorgo.provider.dto;

import com.fasterxml.jackson.annotation.JsonCreator;
import com.fasterxml.jackson.annotation.JsonProperty;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import lombok.Value;

import java.time.LocalTime;

@Value
@Schema(name = "ProviderWeeklyScheduleRequest", description = "Create provider weekly schedule entry")
public class ProviderWeeklyScheduleRequest {

    @Schema(description = "Day of week (1=Mon ... 7=Sun)", requiredMode = Schema.RequiredMode.REQUIRED)
    @NotNull
    @Min(1)
    @Max(7)
    Integer dayOfWeek;

    @Schema(description = "Start time", requiredMode = Schema.RequiredMode.REQUIRED)
    @NotNull
    LocalTime startTime;

    @Schema(description = "End time", requiredMode = Schema.RequiredMode.REQUIRED)
    @NotNull
    LocalTime endTime;

    @Schema(description = "Slot duration minutes")
    @Min(5)
    Integer slotDurationMinutes;

    @JsonCreator
    public ProviderWeeklyScheduleRequest(
            @JsonProperty("dayOfWeek") Integer dayOfWeek,
            @JsonProperty("startTime") LocalTime startTime,
            @JsonProperty("endTime") LocalTime endTime,
            @JsonProperty("slotDurationMinutes") Integer slotDurationMinutes) {
        this.dayOfWeek = dayOfWeek;
        this.startTime = startTime;
        this.endTime = endTime;
        this.slotDurationMinutes = slotDurationMinutes;
    }
}
