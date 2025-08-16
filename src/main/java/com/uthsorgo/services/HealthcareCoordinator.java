package com.uthsorgo.services;

import com.uthsorgo.events.*;
import com.uthsorgo.observers.HealthcareActionHandler;
import java.time.LocalDateTime;

/**
 * Simple healthcare coordinator service
 * Replaces complex mediator pattern with straightforward service orchestration
 * Coordinates notifications, scheduling, and other healthcare operations
 */
public class HealthcareCoordinator {
    
    private final HealthcareActionPublisher actionPublisher;
    private final NotificationService notificationService;
    private final SchedulingService schedulingService;
    private final HealthcareActionHandler actionHandler;
    
    public HealthcareCoordinator() {
        this.actionPublisher = new HealthcareActionPublisher();
        this.notificationService = new NotificationService();
        this.schedulingService = new SchedulingService();
        this.actionHandler = new HealthcareActionHandler(notificationService, schedulingService);
        
        // Register the unified action handler
        setupActionHandlers();
    }
    
    /**
     * Coordinates a patient appointment request with notifications
     * @param patientId Patient identifier
     * @param providerId Provider identifier
     * @param appointmentTime Requested appointment time
     * @param appointmentType Type of appointment
     * @param urgency Urgency level for notifications
     */
    public void requestAppointment(String patientId, String providerId, 
                                 LocalDateTime appointmentTime, String appointmentType, 
                                 String urgency) {
        try {
            // Create and publish appointment scheduling action
            HealthcareAction scheduleAction = HealthcareAction.scheduleAppointment(
                "HEALTHCARE_COORDINATOR", patientId, providerId, appointmentTime, appointmentType);
            actionPublisher.publishAction(scheduleAction);
            
            // Determine notification priority based on urgency
            EventPriority priority = mapUrgencyToPriority(urgency);
            
            // Send confirmation to patient
            HealthcareAction patientNotification = HealthcareAction.sendNotification(
                "HEALTHCARE_COORDINATOR", patientId,
                "Your appointment has been scheduled for " + appointmentTime + 
                " with provider " + providerId,
                "APP_NOTIFICATION", priority);
            actionPublisher.publishAction(patientNotification);
            
            // Notify provider
            HealthcareAction providerNotification = HealthcareAction.sendNotification(
                "HEALTHCARE_COORDINATOR", providerId,
                "New appointment scheduled with patient " + patientId + 
                " at " + appointmentTime + ". Type: " + appointmentType,
                "APP_NOTIFICATION", priority);
            actionPublisher.publishAction(providerNotification);
                
            System.out.println("Successfully coordinated appointment request via actions");
            
        } catch (Exception e) {
            // Handle error and notify about failure
            HealthcareAction errorNotification = HealthcareAction.sendNotification(
                "HEALTHCARE_COORDINATOR", patientId,
                "Failed to schedule your appointment. Please try again or contact support.",
                "APP_NOTIFICATION", EventPriority.HIGH);
            actionPublisher.publishAction(errorNotification);
                
            System.err.println("Failed to coordinate appointment request: " + e.getMessage());
            throw new RuntimeException("Appointment coordination failed", e);
        }
    }
    
    /**
     * Cancels an appointment with notifications
     * @param patientId Patient identifier
     * @param providerId Provider identifier
     * @param appointmentTime Appointment time
     * @param reason Cancellation reason
     */
    public void cancelAppointment(String patientId, String providerId, 
                                LocalDateTime appointmentTime, String reason) {
        try {
            // Create and publish appointment cancellation action
            HealthcareAction cancelAction = HealthcareAction.cancelAppointment(
                "HEALTHCARE_COORDINATOR", patientId, providerId, appointmentTime);
            actionPublisher.publishAction(cancelAction);
            
            // Notify patient about cancellation
            HealthcareAction patientNotification = HealthcareAction.sendNotification(
                "HEALTHCARE_COORDINATOR", patientId,
                "Your appointment scheduled for " + appointmentTime + 
                " has been cancelled. Reason: " + reason,
                "APP_NOTIFICATION", EventPriority.HIGH);
            actionPublisher.publishAction(patientNotification);
            
            // Notify provider about cancellation
            HealthcareAction providerNotification = HealthcareAction.sendNotification(
                "HEALTHCARE_COORDINATOR", providerId,
                "Appointment with patient " + patientId + " at " + appointmentTime + 
                " has been cancelled. Reason: " + reason,
                "APP_NOTIFICATION", EventPriority.MEDIUM);
            actionPublisher.publishAction(providerNotification);
                
            System.out.println("Successfully coordinated appointment cancellation via actions");
            
        } catch (Exception e) {
            System.err.println("Failed to coordinate appointment cancellation: " + e.getMessage());
            throw new RuntimeException("Appointment cancellation coordination failed", e);
        }
    }
    
    /**
     * Sends emergency alert with high priority notifications
     * @param patientId Patient identifier
     * @param emergencyMessage Emergency message
     * @param contactIds Emergency contact identifiers
     */
    public void sendEmergencyAlert(String patientId, String emergencyMessage, String[] contactIds) {
        try {
            // Create and publish emergency alert action
            HealthcareAction emergencyAction = HealthcareAction.emergencyAlert(
                "HEALTHCARE_COORDINATOR", patientId, emergencyMessage, contactIds);
            actionPublisher.publishAction(emergencyAction);
            
            // Log emergency event
            System.out.println("Emergency alert action published for patient " + patientId + 
                             " to " + contactIds.length + " contacts");
                             
        } catch (Exception e) {
            System.err.println("Failed to coordinate emergency alert: " + e.getMessage());
            // Emergency alerts should not fail completely
        }
    }
    
    /**
     * Sends appointment reminders
     * @param patientId Patient identifier
     * @param providerId Provider identifier
     * @param appointmentTime Appointment time
     * @param reminderTime Time before appointment to send reminder
     */
    public void scheduleAppointmentReminder(String patientId, String providerId, 
                                          LocalDateTime appointmentTime, int reminderTime) {
        try {
            // Create and publish reminder action
            HealthcareAction reminderAction = HealthcareAction.sendReminder(
                "HEALTHCARE_COORDINATOR", patientId, providerId, appointmentTime, reminderTime);
            actionPublisher.publishAction(reminderAction);
                
            System.out.println("Appointment reminder action published for patient " + patientId);
            
        } catch (Exception e) {
            System.err.println("Failed to coordinate appointment reminder: " + e.getMessage());
        }
    }
    
    /**
     * Coordinates medication alerts
     * @param patientId Patient identifier
     * @param medicationName Medication name
     * @param alertMessage Alert message
     * @param providerIds Provider identifiers to notify
     */
    public void sendMedicationAlert(String patientId, String medicationName, 
                                  String alertMessage, String[] providerIds) {
        try {
            // Create and publish medication alert action
            HealthcareAction medicationAction = HealthcareAction.medicationAlert(
                "HEALTHCARE_COORDINATOR", patientId, medicationName, alertMessage, providerIds);
            actionPublisher.publishAction(medicationAction);
            
            System.out.println("Medication alert action published for patient " + patientId);
            
        } catch (Exception e) {
            System.err.println("Failed to coordinate medication alert: " + e.getMessage());
        }
    }
    
    private void setupActionHandlers() {
        // Register the unified action handler
        actionPublisher.registerObserver(actionHandler);
        
        System.out.println("Healthcare action handlers registered successfully");
    }
    
    private EventPriority mapUrgencyToPriority(String urgency) {
        if (urgency == null) {
            return EventPriority.MEDIUM;
        }
        
        return switch (urgency.toUpperCase()) {
            case "CRITICAL", "EMERGENCY" -> EventPriority.CRITICAL;
            case "URGENT", "HIGH" -> EventPriority.HIGH;
            case "ROUTINE", "LOW" -> EventPriority.LOW;
            default -> EventPriority.MEDIUM;
        };
    }
    
    // Getters for services (for testing or external access)
    public NotificationService getNotificationService() {
        return notificationService;
    }
    
    public SchedulingService getSchedulingService() {
        return schedulingService;
    }
    
    public HealthcareActionPublisher getActionPublisher() {
        return actionPublisher;
    }
}
