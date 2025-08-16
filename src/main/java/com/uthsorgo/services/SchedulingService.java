package com.uthsorgo.services;

import java.time.LocalDateTime;

/**
 * Service for handling appointment scheduling in the healthcare system
 */
public class SchedulingService {
    
    /**
     * Schedules an appointment
     */
    public String scheduleAppointment(String patientId, String providerId, LocalDateTime dateTime, String type) {
        String appointmentId = "APPT-" + System.currentTimeMillis();
        System.out.println("Scheduled " + type + " appointment: " + appointmentId);
        return appointmentId;
    }
    
    /**
     * Cancels an appointment
     */
    public boolean cancelAppointment(String patientId, String providerId, LocalDateTime dateTime) {
        System.out.println("Cancelled appointment for patient " + patientId);
        return true;
    }
    
    /**
     * Sends appointment reminder
     */
    public void sendReminder(String patientId, String providerId, LocalDateTime appointmentTime) {
        System.out.println("Reminder sent for appointment at " + appointmentTime);
    }
    
    /**
     * Creates appointment (used by SchedulingObserver)
     */
    public String createAppointment(String patientId, String providerId, LocalDateTime dateTime, String type) {
        return scheduleAppointment(patientId, providerId, dateTime, type);
    }
    
    /**
     * Modifies appointment (used by SchedulingObserver)
     */
    public boolean modifyAppointment(String patientId, String providerId, LocalDateTime dateTime, String type) {
        System.out.println("Modified appointment for patient " + patientId);
        return true;
    }
}
