package com.uthsorgo.appointment.mapper;

import com.uthsorgo.appointment.dto.AppointmentResponse;
import com.uthsorgo.appointment.dto.AppointmentWithPatientResponse;
import com.uthsorgo.appointment.dto.AppointmentWithProviderResponse;
import com.uthsorgo.entity.Appointment;
import org.springframework.stereotype.Component;

/**
 * Manual mapper for Appointment entities to avoid timezone conversion issues.
 * 
 * Using a manual mapper instead of MapStruct or Jackson's automatic conversion
 * ensures that LocalTime fields are not affected by timezone settings.
 */
@Component
public class AppointmentMapper {

    /**
     * Convert Appointment entity to AppointmentResponse DTO.
     * Preserves LocalTime values exactly as they are stored without timezone
     * conversion.
     */
    public AppointmentResponse toResponse(Appointment appointment) {
        if (appointment == null) {
            return null;
        }

        return AppointmentResponse.builder()
                .id(appointment.getId())
                .patientId(appointment.getPatient().getId())
                .providerId(appointment.getProvider().getId())
                .appointmentDate(appointment.getAppointmentDate())
                .startTime(appointment.getStartTime()) // Direct assignment prevents timezone conversion
                .durationMinutes(appointment.getDurationMinutes())
                .consultationType(appointment.getConsultationType())
                .status(appointment.getStatus())
                .urgencyLevel(appointment.getUrgencyLevel())
                .notes(appointment.getNotes())
                .videoRoom(appointment.getVideoRoom())
                .build();
    }

    /**
     * Convert Appointment entity to AppointmentWithPatientResponse DTO.
     * Includes patient name and preserves LocalTime values.
     */
    public AppointmentWithPatientResponse toResponseWithPatient(Appointment appointment) {
        if (appointment == null) {
            return null;
        }

        return AppointmentWithPatientResponse.builder()
                .id(appointment.getId())
                .patientId(appointment.getPatient().getId())
                .patientName(appointment.getPatient().getName())
                .providerId(appointment.getProvider().getId())
                .appointmentDate(appointment.getAppointmentDate())
                .startTime(appointment.getStartTime()) // Direct assignment prevents timezone conversion
                .durationMinutes(appointment.getDurationMinutes())
                .consultationType(appointment.getConsultationType())
                .status(appointment.getStatus())
                .urgencyLevel(appointment.getUrgencyLevel())
                .notes(appointment.getNotes())
                .videoRoom(appointment.getVideoRoom())
                .build();
    }

    /**
     * Convert Appointment entity to AppointmentWithProviderResponse DTO.
     * Includes provider name and specialization; preserves LocalTime values.
     */
    public AppointmentWithProviderResponse toResponseWithProvider(Appointment appointment) {
        if (appointment == null) {
            return null;
        }

        return AppointmentWithProviderResponse.builder()
                .id(appointment.getId())
                .patientId(appointment.getPatient().getId())
                .providerId(appointment.getProvider().getId())
                .providerName(appointment.getProvider().getName())
                .providerSpecialization(appointment.getProvider().getSpecialization())
                .appointmentDate(appointment.getAppointmentDate())
                .startTime(appointment.getStartTime())
                .durationMinutes(appointment.getDurationMinutes())
                .consultationType(appointment.getConsultationType())
                .status(appointment.getStatus())
                .urgencyLevel(appointment.getUrgencyLevel())
                .notes(appointment.getNotes())
                .videoRoom(appointment.getVideoRoom())
                .build();
    }
}
