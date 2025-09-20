package com.uthsorgo.appointment.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalTime;

/**
 * Simple DTO representing an appointment slot with minimal data for slot calculations.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AppointmentSlot {
    private LocalTime startTime;
    private Integer durationMinutes;
}