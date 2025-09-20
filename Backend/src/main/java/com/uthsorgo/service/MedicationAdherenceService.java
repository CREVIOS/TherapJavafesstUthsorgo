package com.uthsorgo.service;

import com.fasterxml.jackson.databind.PropertyNamingStrategies;
import com.fasterxml.jackson.databind.annotation.JsonNaming;
import com.uthsorgo.entity.MedicationReminder;
import com.uthsorgo.repository.MedicationReminderRepository;
import com.uthsorgo.user.PatientUser;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Slf4j
public class MedicationAdherenceService {

    private final MedicationReminderRepository reminderRepository;

    /**
     * Mark a medication as taken for a specific reminder and date
     */
    @Transactional
    public void markMedicationTaken(UUID reminderId, UUID patientId, String notes) {
        MedicationReminder reminder = reminderRepository.findById(reminderId)
                .orElseThrow(() -> new IllegalArgumentException("Reminder not found"));

        // Update tracking fields per new schema
        reminder.setLastTakenAt(java.time.Instant.now());
        reminder.setTotalTakenCount((reminder.getTotalTakenCount() == null ? 0 : reminder.getTotalTakenCount()) + 1);
        if (notes != null && !notes.isBlank()) {
            reminder.setLastNotes(notes);
        }
        reminderRepository.save(reminder);
    }

    /**
     * Mark a medication as missed for a specific reminder and date
     */
    @Transactional
    public void markMedicationMissed(UUID reminderId, UUID patientId, String notes) {
        MedicationReminder reminder = reminderRepository.findById(reminderId)
                .orElseThrow(() -> new IllegalArgumentException("Reminder not found"));

        // Update tracking fields per new schema
        reminder.setLastMissedAt(java.time.Instant.now());
        reminder.setTotalMissedCount((reminder.getTotalMissedCount() == null ? 0 : reminder.getTotalMissedCount()) + 1);
        if (notes != null && !notes.isBlank()) {
            reminder.setLastNotes(notes);
        }
        reminderRepository.save(reminder);
    }

    /**
     * Get adherence statistics for a patient within a date range
     */
    @Transactional(readOnly = true)
    public AdherenceStats getAdherenceStats(UUID patientId, LocalDate startDate, LocalDate endDate) {
        // Derived simple stats from current reminders: ratio of reminders with last_taken_at set vs total active reminders
        List<MedicationReminder> reminders = reminderRepository.findTodaysScheduleForPatient(patientId);
        int total = reminders.size();
        int takenLike = (int) reminders.stream().filter(r -> r.getLastTakenAt() != null).count();
        double percentage = total > 0 ? (takenLike * 100.0) / total : 0.0;
        return AdherenceStats.builder()
                .patientId(patientId)
                .startDate(startDate)
                .endDate(endDate)
                .takenCount(takenLike)
                .totalCount(total)
                .adherencePercentage(Math.round(percentage * 100.0) / 100.0)
                .build();
    }

    /**
     * Get today's medication log for a patient
     */
    @Transactional(readOnly = true)
    public List<MedicationLogItem> getTodaysMedicationLog(UUID patientId) {
        int todayDow = LocalDate.now().getDayOfWeek().getValue();
        return reminderRepository.findTodaysScheduleForPatient(patientId).stream()
                .filter(r -> {
                    Integer[] dows = r.getDaysOfWeek();
                    if (dows == null || dows.length == 0) return true;
                    for (Integer d : dows) if (d != null && d == todayDow) return true;
                    return false;
                })
                .map(r -> MedicationLogItem.fromReminder(r))
                .toList();
    }

    /**
     * Get missed medications for a patient
     */
    @Transactional(readOnly = true)
    public List<MedicationLogItem> getMissedMedications(UUID patientId) {
        int todayDow = LocalDate.now().getDayOfWeek().getValue();
        return reminderRepository.findTodaysScheduleForPatient(patientId).stream()
                .filter(r -> {
                    Integer[] dows = r.getDaysOfWeek();
                    if (dows == null || dows.length == 0) return true;
                    for (Integer d : dows) if (d != null && d == todayDow) return true;
                    return false;
                })
                .filter(r -> r.getLastTakenAt() == null)
                .map(MedicationLogItem::fromReminder)
                .toList();
    }

    /**
     * Create daily medication logs for all active reminders
     * This should be called by a scheduled task at midnight
     */
    @Transactional
    public void createDailyMedicationLogs() {
        // No-op with new schema (tracking is embedded in reminders)
    }

    /**
     * Get notification history for a patient within a date range
     */
    @Transactional(readOnly = true)
    public List<com.uthsorgo.entity.NotificationsDeliveryLog> getNotificationHistory(UUID patientId, LocalDate startDate, LocalDate endDate) {
        // This would need to be implemented in the NotificationsDeliveryLogRepository
        // For now, return empty list as placeholder
        return List.of();
    }

    @lombok.Builder
    @lombok.Data
    @JsonNaming(PropertyNamingStrategies.SnakeCaseStrategy.class)
    public static class AdherenceStats {
        private UUID patientId;
        private LocalDate startDate;
        private LocalDate endDate;
        private int takenCount;
        private int totalCount;
        private double adherencePercentage;
    }

    @lombok.Data
    @lombok.Builder
    @JsonNaming(PropertyNamingStrategies.SnakeCaseStrategy.class)
    public static class MedicationLogItem {
        private UUID id;
        private UUID reminderId;
        private UUID patientId;
        private LocalDate takenDate;
        private LocalTime takenTime;
        private boolean wasTaken;
        private java.time.Instant createdAt;
        private MedicationBrief medication;

        public static MedicationLogItem fromReminder(MedicationReminder r) {
            boolean taken = r.getLastTakenAt() != null;
            LocalTime takenTime = taken ? LocalTime.ofInstant(r.getLastTakenAt(), java.time.ZoneId.systemDefault()) : null;
            return MedicationLogItem.builder()
                    .id(r.getId())
                    .reminderId(r.getId())
                    .patientId(r.getPatient().getId())
                    .takenDate(LocalDate.now())
                    .takenTime(takenTime)
                    .wasTaken(taken)
                    .createdAt(r.getUpdatedAt() != null ? r.getUpdatedAt() : r.getCreatedAt())
                    .medication(MedicationBrief.fromEntity(r.getMedication()))
                    .build();
        }
    }

    @lombok.Data
    @lombok.Builder
    @JsonNaming(PropertyNamingStrategies.SnakeCaseStrategy.class)
    public static class MedicationBrief {
        private UUID id;
        private String medicationName;
        private String dosage;
        private String frequency;

        public static MedicationBrief fromEntity(com.uthsorgo.entity.PatientMedication pm) {
            return MedicationBrief.builder()
                    .id(pm.getId())
                    .medicationName(pm.getMedicationName())
                    .dosage(pm.getDosage())
                    .frequency(pm.getFrequency())
                    .build();
        }
    }
}
