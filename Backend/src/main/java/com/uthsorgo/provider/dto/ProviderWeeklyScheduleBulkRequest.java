package com.uthsorgo.provider.dto;

import com.fasterxml.jackson.annotation.JsonCreator;
import com.fasterxml.jackson.annotation.JsonProperty;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import lombok.Value;

import java.util.List;

@Value
@Schema(name = "ProviderWeeklyScheduleBulkRequest", description = "Request for bulk updating provider weekly schedules")
public class ProviderWeeklyScheduleBulkRequest {

    @Schema(description = "List of weekly schedule entries to add", requiredMode = Schema.RequiredMode.REQUIRED)
    @NotNull
    @Valid
    List<ProviderWeeklyScheduleRequest> schedules;

    @JsonCreator
    public ProviderWeeklyScheduleBulkRequest(@JsonProperty("schedules") List<ProviderWeeklyScheduleRequest> schedules) {
        this.schedules = schedules;
    }
}
