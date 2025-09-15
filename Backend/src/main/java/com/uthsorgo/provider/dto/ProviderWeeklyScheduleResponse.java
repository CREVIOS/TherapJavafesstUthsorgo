package com.uthsorgo.provider.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalTime;
import java.util.UUID;

/**
 * DTO for returning ProviderWeeklySchedule entity data with only necessary provider information.
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ProviderWeeklyScheduleResponse {
    private UUID id;
    private UUID providerId;
    private Integer dayOfWeek;
    private LocalTime startTime;
    private LocalTime endTime;
    private Integer slotDurationMinutes;
    private Boolean isActive;
    private Integer dayOfWeekAsJava;
}
