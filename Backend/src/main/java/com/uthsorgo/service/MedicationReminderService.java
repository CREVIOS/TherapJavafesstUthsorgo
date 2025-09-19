package com.uthsorgo.service;

import com.uthsorgo.entity.MedicationReminder;
import com.uthsorgo.entity.PatientMedication;
import com.uthsorgo.repository.MedicationReminderRepository;
import com.uthsorgo.user.User;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalTime;
import java.time.OffsetTime;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.util.List;
import java.util.UUID;

/**
 * Service responsible for processing medication reminders and sending notifications
 * to patients at the scheduled times.
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class MedicationReminderService {

    private final MedicationReminderRepository reminderRepository;
    private final NotificationService notificationService;
    
    /**
     * Scheduled task that runs every minute to check for medication reminders
     * that need to be processed and sent to patients.
     */
    @Scheduled(fixedRate = 60000) // Run every minute (60,000 ms)
    @Transactional
    public void processReminderNotifications() {
        try {
            // Get current time with offset
            OffsetTime currentTime = OffsetTime.now();
            
            // Buffer time in minutes (check for reminders within this window)
            int bufferMinutes = 2;
            
            // Calculate start and end time range for checking reminders
            OffsetTime startTime = currentTime.minusMinutes(bufferMinutes);
            OffsetTime endTime = currentTime;
            
            log.debug("Checking medication reminders between {} and {}", startTime, endTime);
            
            // Find active reminders that are scheduled for the current time window
            // This uses the repository method to find reminders that are pending until the current time
            List<MedicationReminder> pendingReminders = reminderRepository.findPendingUntil(endTime);
            
            // Log how many reminders were found
            log.debug("Found {} pending medication reminders", pendingReminders.size());
            
            // Process each pending reminder
            for (MedicationReminder reminder : pendingReminders) {
                // Only process reminders that are active and within the current time window
                OffsetTime scheduledTime = reminder.getScheduledTime();
                
                if (reminder.getReminderActive() && 
                   (scheduledTime.isAfter(startTime) || scheduledTime.equals(startTime)) && 
                   (scheduledTime.isBefore(endTime) || scheduledTime.equals(endTime))) {
                    
                    // Get the medication name for the notification
                    PatientMedication medication = reminder.getMedication();
                    String medicationName = medication.getMedicationName();
                    
                    // Get the patient user for the notification
                    User patient = reminder.getPatient();
                    
                    // Send the notification
                    try {
                        log.info("Sending medication reminder to patient {} for {}", patient.getId(), medicationName);
                        notificationService.sendMedicationReminder(patient, medicationName);
                        
                        // Mark the reminder as inactive (sent)
                        reminder.setReminderActive(false);
                        reminderRepository.save(reminder);
                        
                        log.debug("Medication reminder sent and marked as inactive");
                    } catch (Exception e) {
                        log.error("Failed to send medication reminder for {}: {}", medicationName, e.getMessage());
                    }
                }
            }
        } catch (Exception e) {
            log.error("Error processing medication reminders: {}", e.getMessage(), e);
        }
    }

    /**
     * Get today's medication schedule for a patient.
     * Returns all active medication reminders scheduled for today.
     * 
     * @param patientId The patient's UUID
     * @return List of medication reminders for today
     */
    @Transactional(readOnly = true)
    public List<MedicationReminder> getTodaysSchedule(UUID patientId) {
        log.debug("Fetching today's medication schedule for patient: {}", patientId);
        List<MedicationReminder> allReminders = reminderRepository.findTodaysScheduleForPatient(patientId);
        
        // Filter by today's day of week (1=Monday, 7=Sunday in ISO format)
        int todayDayOfWeek = java.time.LocalDate.now().getDayOfWeek().getValue();
        
        return allReminders.stream()
                .filter(reminder -> {
                    Integer[] daysOfWeek = reminder.getDaysOfWeek();
                    if (daysOfWeek == null || daysOfWeek.length == 0) {
                        return true; // If no specific days set, include it
                    }
                    for (Integer day : daysOfWeek) {
                        if (day != null && day.equals(todayDayOfWeek)) {
                            return true;
                        }
                    }
                    return false;
                })
                .collect(java.util.stream.Collectors.toList());
    }
}
