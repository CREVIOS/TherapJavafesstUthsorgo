package com.uthsorgo.appointment.dto;

import com.uthsorgo.entity.enums.AppointmentStatus;
import com.uthsorgo.entity.enums.ConsultationType;
import com.uthsorgo.entity.enums.UrgencyLevel;
import io.swagger.v3.oas.annotations.media.Schema;
import com.fasterxml.jackson.databind.PropertyNamingStrategies;
import com.fasterxml.jackson.databind.annotation.JsonNaming;
import lombok.Builder;
import lombok.Value;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.UUID;

@Value
@Builder
@Schema(name = "AppointmentResponse", description = "Appointment details")
@JsonNaming(PropertyNamingStrategies.SnakeCaseStrategy.class)
public class AppointmentResponse {
    UUID id;
    UUID patientId;
    UUID providerId;
    LocalDate appointmentDate;
    LocalTime startTime;
    Integer durationMinutes;
    ConsultationType consultationType;
    AppointmentStatus status;
    UrgencyLevel urgencyLevel;
    String notes;
    String videoRoom;
}
