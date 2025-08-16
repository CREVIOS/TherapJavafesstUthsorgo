package com.uthsorgo.observers;

import java.time.LocalDateTime;

import com.uthsorgo.events.HealthcareAction;
import com.uthsorgo.events.HealthcareActionObserver;
import com.uthsorgo.services.NotificationService;
import com.uthsorgo.services.SchedulingService;

/**
 * Unified action handler that replaces multiple specialized observers
 * Handles all healthcare actions through direct service calls
 */
public class HealthcareActionHandler implements HealthcareActionObserver {
    
    private final NotificationService notificationService;
    private final SchedulingService schedulingService;
    
    public HealthcareActionHandler(NotificationService notificationService, 
                                 SchedulingService schedulingService) {
        this.notificationService = notificationService;
        this.schedulingService = schedulingService;
    }
    
    @Override
    public void handleAction(HealthcareAction action) {
        try {
            switch (action.getActionType()) {
                case HealthcareAction.SEND_NOTIFICATION:
                    handleNotification(action);
                    break;
                case HealthcareAction.SCHEDULE_APPOINTMENT:
                    handleScheduleAppointment(action);
                    break;
                case HealthcareAction.CANCEL_APPOINTMENT:
                    handleCancelAppointment(action);
                    break;
                case HealthcareAction.SEND_REMINDER:
                    handleSendReminder(action);
                    break;
                case HealthcareAction.EMERGENCY_ALERT:
                    handleEmergencyAlert(action);
                    break;
                case HealthcareAction.MEDICATION_ALERT:
                    handleMedicationAlert(action);
                    break;
                default:
                    System.out.println("Unknown action type: " + action.getActionType());
                    break;
            }
        } catch (Exception e) {
            System.err.println("Error handling action " + action.getActionId() + ": " + e.getMessage());
        }
    }
    
    @Override
    public String[] getHandledActionTypes() {
        return new String[]{
            HealthcareAction.SEND_NOTIFICATION,
            HealthcareAction.SCHEDULE_APPOINTMENT,
            HealthcareAction.CANCEL_APPOINTMENT,
            HealthcareAction.SEND_REMINDER,
            HealthcareAction.EMERGENCY_ALERT,
            HealthcareAction.MEDICATION_ALERT
        };
    }
    
    @Override
    public String getObserverName() {
        return "HealthcareActionHandler";
    }
    
    private void handleNotification(HealthcareAction action) {
        String recipientId = action.getDataAsString("recipientId");
        String message = action.getDataAsString("message");
        String notificationType = action.getDataAsString("notificationType");
        
        notificationService.sendNotification(recipientId, message, notificationType);
        System.out.println("✓ Notification sent via action handler: " + action.getActionId());
    }
    
    private void handleScheduleAppointment(HealthcareAction action) {
        String patientId = action.getDataAsString("patientId");
        String providerId = action.getDataAsString("providerId");
        LocalDateTime dateTime = (LocalDateTime) action.getData("dateTime");
        String appointmentType = action.getDataAsString("appointmentType");
        
        String appointmentId = schedulingService.scheduleAppointment(patientId, providerId, dateTime, appointmentType);
        System.out.println("✓ Appointment scheduled via action handler: " + appointmentId);
    }
    
    private void handleCancelAppointment(HealthcareAction action) {
        String patientId = action.getDataAsString("patientId");
        String providerId = action.getDataAsString("providerId");
        LocalDateTime dateTime = (LocalDateTime) action.getData("dateTime");
        
        boolean cancelled = schedulingService.cancelAppointment(patientId, providerId, dateTime);
        System.out.println("✓ Appointment cancellation via action handler: " + cancelled);
    }
    
    private void handleSendReminder(HealthcareAction action) {
        String patientId = action.getDataAsString("patientId");
        String providerId = action.getDataAsString("providerId");
        LocalDateTime appointmentTime = (LocalDateTime) action.getData("appointmentTime");
        
        schedulingService.sendReminder(patientId, providerId, appointmentTime);
        System.out.println("✓ Reminder sent via action handler for patient: " + patientId);
    }
    
    private void handleEmergencyAlert(HealthcareAction action) {
        String patientId = action.getDataAsString("patientId");
        String message = action.getDataAsString("message");
        String[] emergencyContacts = (String[]) action.getData("emergencyContacts");
        
        // Send emergency notifications to all contacts
        for (String contact : emergencyContacts) {
            notificationService.sendNotification(contact, 
                "EMERGENCY: " + message + " - Patient: " + patientId, 
                "SMS");
        }
        System.out.println("✓ Emergency alert sent via action handler for patient: " + patientId);
    }
    
    private void handleMedicationAlert(HealthcareAction action) {
        String patientId = action.getDataAsString("patientId");
        String medicationName = action.getDataAsString("medicationName");
        String message = action.getDataAsString("message");
        String[] recipients = (String[]) action.getData("recipients");
        
        // Send medication alerts to all recipients
        for (String recipient : recipients) {
            notificationService.sendNotification(recipient,
                "Medication Alert - " + medicationName + ": " + message + " (Patient: " + patientId + ")",
                "APP_NOTIFICATION");
        }
        System.out.println("✓ Medication alert sent via action handler for: " + medicationName);
    }
}
