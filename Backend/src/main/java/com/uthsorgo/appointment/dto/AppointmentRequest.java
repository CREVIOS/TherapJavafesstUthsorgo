package com.uthsorgo.appointment.dto;

import com.fasterxml.jackson.databind.PropertyNamingStrategies;
import com.fasterxml.jackson.databind.annotation.JsonNaming;
import com.uthsorgo.entity.enums.ConsultationType;
import com.uthsorgo.entity.enums.UrgencyLevel;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import lombok.Value;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.UUID;

@Value
@Schema(name = "AppointmentRequest", description = "Create/update appointment payload")
@JsonNaming(PropertyNamingStrategies.SnakeCaseStrategy.class)
public class AppointmentRequest {

    @Schema(description = "Patient ID", requiredMode = Schema.RequiredMode.REQUIRED)
    @NotNull
    UUID patientId;

    @Schema(description = "Provider ID", requiredMode = Schema.RequiredMode.REQUIRED)
    @NotNull
    UUID providerId;

    @Schema(description = "Appointment date", requiredMode = Schema.RequiredMode.REQUIRED)
    @NotNull
    LocalDate appointmentDate;

    @Schema(description = "Start time", requiredMode = Schema.RequiredMode.REQUIRED)
    @NotNull
    LocalTime startTime;

    @Schema(description = "Duration in minutes")
    @Positive
    Integer durationMinutes;

    @Schema(description = "Consultation type")
    @com.fasterxml.jackson.databind.annotation.JsonDeserialize(using = com.uthsorgo.json.ConsultationTypeDeserializer.class)
    ConsultationType consultationType;

    @Schema(description = "Urgency level")
    UrgencyLevel urgencyLevel;

    @Schema(description = "Notes")
    String notes;

    @Schema(description = "Predefined video room name (optional)")
    String videoRoom;

    @Schema(description = "Related consultation ID for follow-up appointments")
    UUID relatedConsultationId;
}
