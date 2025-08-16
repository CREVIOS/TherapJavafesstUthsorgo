package com.uthsorgo.events;

import java.time.LocalDateTime;

/**
 * Event triggered for appointment-related actions
 * Handles scheduling, cancellation, and modification events
 */
public class AppointmentEvent extends HealthcareEvent {
    
    // Event type constants
    public static final String APPOINTMENT_SCHEDULED = "APPOINTMENT_SCHEDULED";
    public static final String APPOINTMENT_CANCELLED = "APPOINTMENT_CANCELLED";
    public static final String APPOINTMENT_MODIFIED = "APPOINTMENT_MODIFIED";
    public static final String APPOINTMENT_REMINDER = "APPOINTMENT_REMINDER";
    
    private final String patientId;
    private final String providerId;
    private final LocalDateTime appointmentTime;
    private final String appointmentType;
    private final EventPriority priority;
    
    public AppointmentEvent(String eventType, String sourceId, String patientId, 
                          String providerId, LocalDateTime appointmentTime, 
                          String appointmentType, EventPriority priority) {
        super(eventType, sourceId);
        this.patientId = patientId;
        this.providerId = providerId;
        this.appointmentTime = appointmentTime;
        this.appointmentType = appointmentType;
        this.priority = priority != null ? priority : EventPriority.MEDIUM;
        
        // Add data to the event
        addData("patientId", patientId);
        addData("providerId", providerId);
        addData("appointmentTime", appointmentTime);
        addData("appointmentType", appointmentType);
    }
    
    @Override
    public String getDescription() {
        return String.format("Appointment %s: Patient %s with Provider %s at %s (%s)", 
                           getEventType().toLowerCase().replace("appointment_", ""),
                           patientId, providerId, appointmentTime, appointmentType);
    }
    
    @Override
    public EventPriority getPriority() {
        return priority;
    }
    
    // Getters
    public String getPatientId() {
        return patientId;
    }
    
    public String getProviderId() {
        return providerId;
    }
    
    public LocalDateTime getAppointmentTime() {
        return appointmentTime;
    }
    
    public String getAppointmentType() {
        return appointmentType;
    }
    
    // Factory methods for common appointment events
    public static AppointmentEvent scheduled(String sourceId, String patientId, 
                                           String providerId, LocalDateTime appointmentTime, 
                                           String appointmentType) {
        return new AppointmentEvent(APPOINTMENT_SCHEDULED, sourceId, patientId, 
                                  providerId, appointmentTime, appointmentType, EventPriority.MEDIUM);
    }
    
    public static AppointmentEvent cancelled(String sourceId, String patientId, 
                                           String providerId, LocalDateTime appointmentTime, 
                                           String appointmentType) {
        return new AppointmentEvent(APPOINTMENT_CANCELLED, sourceId, patientId, 
                                  providerId, appointmentTime, appointmentType, EventPriority.HIGH);
    }
    
    public static AppointmentEvent reminder(String sourceId, String patientId, 
                                          String providerId, LocalDateTime appointmentTime, 
                                          String appointmentType) {
        return new AppointmentEvent(APPOINTMENT_REMINDER, sourceId, patientId, 
                                  providerId, appointmentTime, appointmentType, EventPriority.LOW);
    }
}
