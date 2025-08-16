package com.uthsorgo.services;

import java.time.LocalDateTime;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Simple scheduling service for healthcare appointments
 * Replaces complex command pattern with straightforward service methods
 */
public class SchedulingService {
    
    private final Map<String, AppointmentDetails> appointments;
    
    public SchedulingService() {
        this.appointments = new ConcurrentHashMap<>();
    }
    
    /**
     * Schedules a new appointment
     * @param patientId Patient identifier
     * @param providerId Provider identifier
     * @param dateTime Appointment date and time
     * @param appointmentType Type of appointment
     * @return Appointment ID
     */
    public String scheduleAppointment(String patientId, String providerId, 
                                    LocalDateTime dateTime, String appointmentType) {
        // Validate input
        validateSchedulingInput(patientId, providerId, dateTime, appointmentType);
        
        try {
            // Check availability
            if (!isProviderAvailable(providerId, dateTime)) {
                throw new RuntimeException("Provider " + providerId + " is not available at " + dateTime);
            }
            
            // Create appointment
            String appointmentId = createAppointment(patientId, providerId, dateTime, appointmentType);
            
            return appointmentId;
            
        } catch (Exception e) {
            System.err.println("Failed to schedule appointment: " + e.getMessage());
            throw new RuntimeException("Appointment scheduling failed", e);
        }
    }
    
    /**
     * Creates appointment record (used by observer)
     * @param patientId Patient identifier
     * @param providerId Provider identifier
     * @param dateTime Appointment date and time
     * @param appointmentType Type of appointment
     * @return Appointment ID
     */
    public String createAppointment(String patientId, String providerId, 
                                  LocalDateTime dateTime, String appointmentType) {
        String appointmentId = "APPT-" + System.currentTimeMillis();
        
        AppointmentDetails details = new AppointmentDetails(appointmentId, patientId, 
                                                           providerId, dateTime, appointmentType, "SCHEDULED");
        appointments.put(appointmentId, details);
        
        System.out.println("Appointment created: " + appointmentId);
        return appointmentId;
    }
    
    /**
     * Cancels an existing appointment
     * @param patientId Patient identifier
     * @param providerId Provider identifier
     * @param dateTime Appointment date and time
     * @return true if cancellation was successful
     */
    public boolean cancelAppointment(String patientId, String providerId, LocalDateTime dateTime) {
        try {
            // Find appointment
            String appointmentId = findAppointment(patientId, providerId, dateTime);
            if (appointmentId != null) {
                AppointmentDetails details = appointments.get(appointmentId);
                details.status = "CANCELLED";
                
                System.out.println("Appointment cancelled: " + appointmentId);
                return true;
            }
            return false;
        } catch (Exception e) {
            System.err.println("Failed to cancel appointment: " + e.getMessage());
            return false;
        }
    }
    
    /**
     * Modifies an existing appointment
     * @param patientId Patient identifier
     * @param providerId Provider identifier
     * @param newDateTime New appointment date and time
     * @param appointmentType Appointment type
     * @return true if modification was successful
     */
    public boolean modifyAppointment(String patientId, String providerId, 
                                   LocalDateTime newDateTime, String appointmentType) {
        try {
            // TODO: Implement appointment modification logic
            System.out.println("Appointment modified for patient " + patientId + 
                             " with provider " + providerId + " to " + newDateTime);
            
            return true;
        } catch (Exception e) {
            System.err.println("Failed to modify appointment: " + e.getMessage());
            return false;
        }
    }
    
    /**
     * Sends appointment reminder
     * @param patientId Patient identifier
     * @param providerId Provider identifier
     * @param appointmentTime Appointment time
     */
    public void sendReminder(String patientId, String providerId, LocalDateTime appointmentTime) {
        try {
            System.out.println("Sending appointment reminder to patient " + patientId + 
                             " for appointment with " + providerId + " at " + appointmentTime);
            
            // This would typically trigger a notification
            // The notification will be handled by the event system
        } catch (Exception e) {
            System.err.println("Failed to send reminder: " + e.getMessage());
        }
    }
    
    /**
     * Checks if provider is available at given time
     * @param providerId Provider identifier
     * @param dateTime Requested date and time
     * @return true if available
     */
    public boolean isProviderAvailable(String providerId, LocalDateTime dateTime) {
        // TODO: Implement actual availability checking
        // For now, return true (mock implementation)
        return true;
    }
    
    /**
     * Gets appointment details
     * @param appointmentId Appointment identifier
     * @return Appointment details or null if not found
     */
    public AppointmentDetails getAppointment(String appointmentId) {
        return appointments.get(appointmentId);
    }
    
    private void validateSchedulingInput(String patientId, String providerId, 
                                       LocalDateTime dateTime, String appointmentType) {
        if (patientId == null || patientId.trim().isEmpty()) {
            throw new IllegalArgumentException("Patient ID cannot be null or empty");
        }
        if (providerId == null || providerId.trim().isEmpty()) {
            throw new IllegalArgumentException("Provider ID cannot be null or empty");
        }
        if (dateTime == null) {
            throw new IllegalArgumentException("Appointment date/time cannot be null");
        }
        if (dateTime.isBefore(LocalDateTime.now())) {
            throw new IllegalArgumentException("Appointment cannot be scheduled in the past");
        }
        if (appointmentType == null || appointmentType.trim().isEmpty()) {
            throw new IllegalArgumentException("Appointment type cannot be null or empty");
        }
    }
    
    private String findAppointment(String patientId, String providerId, LocalDateTime dateTime) {
        for (Map.Entry<String, AppointmentDetails> entry : appointments.entrySet()) {
            AppointmentDetails details = entry.getValue();
            if (details.patientId.equals(patientId) && 
                details.providerId.equals(providerId) && 
                details.dateTime.equals(dateTime)) {
                return entry.getKey();
            }
        }
        return null;
    }
    
    /**
     * Inner class to hold appointment details
     */
    public static class AppointmentDetails {
        public final String appointmentId;
        public final String patientId;
        public final String providerId;
        public final LocalDateTime dateTime;
        public final String appointmentType;
        public String status;
        
        public AppointmentDetails(String appointmentId, String patientId, String providerId, 
                                LocalDateTime dateTime, String appointmentType, String status) {
            this.appointmentId = appointmentId;
            this.patientId = patientId;
            this.providerId = providerId;
            this.dateTime = dateTime;
            this.appointmentType = appointmentType;
            this.status = status;
        }
    }
}
