package com.uthsorgo.events;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.Map;

/**
 * Simplified event class for healthcare actions
 * Replaces complex event hierarchy with a single, flexible action class
 */
public class HealthcareAction {
    
    // Action types
    public static final String SEND_NOTIFICATION = "SEND_NOTIFICATION";
    public static final String SCHEDULE_APPOINTMENT = "SCHEDULE_APPOINTMENT";
    public static final String CANCEL_APPOINTMENT = "CANCEL_APPOINTMENT";
    public static final String SEND_REMINDER = "SEND_REMINDER";
    public static final String EMERGENCY_ALERT = "EMERGENCY_ALERT";
    public static final String MEDICATION_ALERT = "MEDICATION_ALERT";
    
    private final String actionId;
    private final String actionType;
    private final String sourceId;
    private final LocalDateTime timestamp;
    private final EventPriority priority;
    private final Map<String, Object> data;
    
    public HealthcareAction(String actionType, String sourceId, EventPriority priority) {
        this.actionId = "ACTION-" + System.currentTimeMillis();
        this.actionType = actionType;
        this.sourceId = sourceId;
        this.priority = priority != null ? priority : EventPriority.MEDIUM;
        this.timestamp = LocalDateTime.now();
        this.data = new HashMap<>();
    }
    
    // Getters
    public String getActionId() {
        return actionId;
    }
    
    public String getActionType() {
        return actionType;
    }
    
    public String getSourceId() {
        return sourceId;
    }
    
    public LocalDateTime getTimestamp() {
        return timestamp;
    }
    
    public EventPriority getPriority() {
        return priority;
    }
    
    public Map<String, Object> getData() {
        return data;
    }
    
    // Helper methods
    public HealthcareAction withData(String key, Object value) {
        data.put(key, value);
        return this;
    }
    
    public Object getData(String key) {
        return data.get(key);
    }
    
    public String getDataAsString(String key) {
        Object value = data.get(key);
        return value != null ? value.toString() : null;
    }
    
    // Factory methods for common actions
    public static HealthcareAction sendNotification(String sourceId, String recipientId, 
                                                  String message, String type, EventPriority priority) {
        return new HealthcareAction(SEND_NOTIFICATION, sourceId, priority)
                .withData("recipientId", recipientId)
                .withData("message", message)
                .withData("notificationType", type);
    }
    
    public static HealthcareAction scheduleAppointment(String sourceId, String patientId, 
                                                     String providerId, LocalDateTime dateTime, 
                                                     String appointmentType) {
        return new HealthcareAction(SCHEDULE_APPOINTMENT, sourceId, EventPriority.MEDIUM)
                .withData("patientId", patientId)
                .withData("providerId", providerId)
                .withData("dateTime", dateTime)
                .withData("appointmentType", appointmentType);
    }
    
    public static HealthcareAction cancelAppointment(String sourceId, String patientId, 
                                                   String providerId, LocalDateTime dateTime) {
        return new HealthcareAction(CANCEL_APPOINTMENT, sourceId, EventPriority.HIGH)
                .withData("patientId", patientId)
                .withData("providerId", providerId)
                .withData("dateTime", dateTime);
    }
    
    public static HealthcareAction emergencyAlert(String sourceId, String patientId, 
                                                String message, String[] emergencyContacts) {
        return new HealthcareAction(EMERGENCY_ALERT, sourceId, EventPriority.CRITICAL)
                .withData("patientId", patientId)
                .withData("message", message)
                .withData("emergencyContacts", emergencyContacts);
    }
    
    public static HealthcareAction medicationAlert(String sourceId, String patientId, 
                                                 String medicationName, String alertMessage, 
                                                 String[] recipients) {
        return new HealthcareAction(MEDICATION_ALERT, sourceId, EventPriority.HIGH)
                .withData("patientId", patientId)
                .withData("medicationName", medicationName)
                .withData("message", alertMessage)
                .withData("recipients", recipients);
    }
    
    public static HealthcareAction sendReminder(String sourceId, String patientId, 
                                              String providerId, LocalDateTime appointmentTime, 
                                              int minutesBefore) {
        return new HealthcareAction(SEND_REMINDER, sourceId, EventPriority.LOW)
                .withData("patientId", patientId)
                .withData("providerId", providerId)
                .withData("appointmentTime", appointmentTime)
                .withData("minutesBefore", minutesBefore);
    }
    
    @Override
    public String toString() {
        return String.format("HealthcareAction{id='%s', type='%s', source='%s', priority=%s, timestamp=%s}",
                actionId, actionType, sourceId, priority, timestamp);
    }
}
