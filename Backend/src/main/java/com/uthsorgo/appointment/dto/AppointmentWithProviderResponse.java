package com.uthsorgo.appointment.dto;

import com.fasterxml.jackson.databind.PropertyNamingStrategies;
import com.fasterxml.jackson.databind.annotation.JsonNaming;
import com.uthsorgo.entity.enums.AppointmentStatus;
import com.uthsorgo.entity.enums.ConsultationType;
import com.uthsorgo.entity.enums.UrgencyLevel;
import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Builder;
import lombok.Value;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.UUID;

@Value
@Builder
@Schema(name = "AppointmentWithProviderResponse", description = "Appointment details with provider information")
@JsonNaming(PropertyNamingStrategies.SnakeCaseStrategy.class)
public class AppointmentWithProviderResponse {
    UUID id;
    UUID patientId;
    UUID providerId;
    String providerName;
    String providerSpecialization;
    LocalDate appointmentDate;
    LocalTime startTime;
    Integer durationMinutes;
    ConsultationType consultationType;
    AppointmentStatus status;
    UrgencyLevel urgencyLevel;
    String notes;
    String videoRoom;
}


