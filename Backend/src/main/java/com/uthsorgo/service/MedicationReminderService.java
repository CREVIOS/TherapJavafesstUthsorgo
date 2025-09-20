package com.uthsorgo.service;

import com.uthsorgo.entity.MedicationReminder;
import com.uthsorgo.entity.PatientMedication;
import com.uthsorgo.repository.MedicationReminderRepository;
import com.uthsorgo.service.MedicationAdherenceService;
import com.uthsorgo.user.User;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalTime;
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
    private final MedicationAdherenceService adherenceService;
    
    /**
     * Scheduled task that runs every minute to check for medication reminders
     * that need to be processed and sent to patients.
     */
    @Scheduled(fixedRate = 60000) // Run every minute (60,000 ms)
    @Transactional
    public void processReminderNotifications() {
        try {
            // Get current time
            LocalTime currentTime = LocalTime.now();
            
            // Buffer time in minutes (check for reminders within this window)
            int bufferMinutes = 2;
            
            // Calculate start and end time range for checking reminders
            LocalTime startTime = currentTime.minusMinutes(bufferMinutes);
            LocalTime endTime = currentTime;
            
            log.debug("Checking medication reminders between {} and {}", startTime, endTime);
            
            // Find active reminders that are scheduled for the current time window
            // This uses the repository method to find reminders that are pending until the current time
            List<MedicationReminder> pendingReminders = reminderRepository.findPendingUntil(endTime);
            
            // Log how many reminders were found
            log.debug("Found {} pending medication reminders", pendingReminders.size());
            
            // Process each pending reminder
            for (MedicationReminder reminder : pendingReminders) {
                // Only process reminders that are active and within the current time window
                LocalTime scheduledTime = reminder.getScheduledTime();
                
                if (Boolean.TRUE.equals(reminder.getIsActive()) && 
                   (scheduledTime.isAfter(startTime) || scheduledTime.equals(startTime)) && 
                   (scheduledTime.isBefore(endTime) || scheduledTime.equals(endTime))) {
                    
                    // Check if we already sent a notification for this reminder today
                    // This prevents duplicate notifications for the same reminder
                    if (hasNotificationBeenSentToday(reminder)) {
                        log.debug("Notification already sent today for reminder {}", reminder.getId());
                        continue;
                    }
                    
                    // Get the medication name for the notification
                    PatientMedication medication = reminder.getMedication();
                    String medicationName = medication.getMedicationName();
                    
                    // Get the patient user for the notification
                    User patient = reminder.getPatient();
                    
                    // Send the notification using enhanced channels
                    try {
                        log.info("Sending medication reminder to patient {} for {}", patient.getId(), medicationName);
                        
                        // Use enhanced notification with multiple channels
                        String scheduledTimeStr = reminder.getScheduledTime().toString();
                        notificationService.sendMedicationReminderWithChannels(
                            patient, 
                            medicationName, 
                            scheduledTimeStr, 
                            reminder.getTimeOfDay()
                        );
                        
                        // Mark that we've sent a notification for this reminder today
                        markNotificationSentToday(reminder);
                        
                        log.debug("Medication reminder sent successfully via multiple channels");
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
     * Check if a notification has already been sent for this reminder today
     */
    private boolean hasNotificationBeenSentToday(MedicationReminder reminder) {
        if (reminder.getLastSentAt() == null) {
            return false;
        }
        
        // Check if notification was sent today
        java.time.LocalDate today = java.time.LocalDate.now();
        java.time.LocalDate lastSentDate = java.time.LocalDate.ofInstant(
                reminder.getLastSentAt(), 
                java.time.ZoneId.systemDefault()
        );
        
        return today.equals(lastSentDate);
    }

    /**
     * Mark that a notification has been sent for this reminder today
     */
    private void markNotificationSentToday(MedicationReminder reminder) {
        try {
            // Update the reminder with notification tracking
            reminder.setLastSentAt(java.time.Instant.now());
            reminder.setTotalSentCount((reminder.getTotalSentCount() == null ? 0 : reminder.getTotalSentCount()) + 1);
            reminderRepository.save(reminder);
            
            log.debug("Marked notification as sent for reminder {} on {}", reminder.getId(), java.time.LocalDate.now());
        } catch (Exception e) {
            log.error("Failed to mark notification sent for reminder {}: {}", reminder.getId(), e.getMessage());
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
        
        // First, let's check if there are any reminders at all for this patient
        List<MedicationReminder> allRemindersForPatient = reminderRepository.findAllForPatient(patientId);
        log.debug("Found {} total reminders for patient {}", allRemindersForPatient.size(), patientId);
        
        List<MedicationReminder> allReminders = reminderRepository.findTodaysScheduleForPatient(patientId);
        log.debug("Found {} active reminders for patient {}", allReminders.size(), patientId);
        
        // Filter by today's day of week (1=Monday, 7=Sunday in ISO format)
        int todayDayOfWeek = java.time.LocalDate.now().getDayOfWeek().getValue();
        log.debug("Today's day of week: {}", todayDayOfWeek);
        
        List<MedicationReminder> filteredReminders = allReminders.stream()
                .filter(reminder -> {
                    Integer[] daysOfWeek = reminder.getDaysOfWeek();
                    if (daysOfWeek == null || daysOfWeek.length == 0) {
                        log.debug("Reminder {} has no specific days, including it", reminder.getId());
                        return true; // If no specific days set, include it
                    }
                    for (Integer day : daysOfWeek) {
                        if (day != null && day.equals(todayDayOfWeek)) {
                            log.debug("Reminder {} matches today's day of week", reminder.getId());
                            return true;
                        }
                    }
                    log.debug("Reminder {} does not match today's day of week. Days: {}", reminder.getId(), java.util.Arrays.toString(daysOfWeek));
                    return false;
                })
                .collect(java.util.stream.Collectors.toList());
        
        log.debug("Final filtered reminders count: {}", filteredReminders.size());
        return filteredReminders;
    }

    /**
     * Scheduled task that runs at midnight to create daily medication logs
     * for all active reminders.
     */
    @Scheduled(cron = "0 0 0 * * ?") // Run at midnight every day
    @Transactional
    public void createDailyMedicationLogs() {
        try {
            log.info("Creating daily medication logs for all patients");
            adherenceService.createDailyMedicationLogs();
            log.info("Daily medication logs created successfully");
        } catch (Exception e) {
            log.error("Error creating daily medication logs: {}", e.getMessage(), e);
        }
    }

    /**
     * Scheduled task that runs at midnight to reset daily notification counts
     * for all medication reminders.
     */
    // No daily reset needed; totals are cumulative per schema
}
