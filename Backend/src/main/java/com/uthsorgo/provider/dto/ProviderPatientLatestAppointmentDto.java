package com.uthsorgo.provider.dto;

import java.util.UUID;

/**
 * Tuple of patient and their latest COMPLETED appointment with a provider.
 */
public class ProviderPatientLatestAppointmentDto {

    private UUID patientId;
    private UUID appointmentId;

    public ProviderPatientLatestAppointmentDto() {}

    public ProviderPatientLatestAppointmentDto(UUID patientId, UUID appointmentId) {
        this.patientId = patientId;
        this.appointmentId = appointmentId;
    }

    public UUID getPatientId() {
        return patientId;
    }

    public void setPatientId(UUID patientId) {
        this.patientId = patientId;
    }

    public UUID getAppointmentId() {
        return appointmentId;
    }

    public void setAppointmentId(UUID appointmentId) {
        this.appointmentId = appointmentId;
    }
}


