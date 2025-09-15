package com.uthsorgo.appointment.dto;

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
@Schema(name = "AppointmentWithPatientResponse", description = "Appointment details with patient information")
public class AppointmentWithPatientResponse {
    UUID id;
    UUID patientId;
    String patientName;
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
