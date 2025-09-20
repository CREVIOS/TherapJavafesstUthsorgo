package com.uthsorgo.controller;

import com.fasterxml.jackson.databind.PropertyNamingStrategies;
import com.fasterxml.jackson.databind.annotation.JsonNaming;
import com.uthsorgo.entity.MedicationReminder;
import com.uthsorgo.entity.PatientMedication;
import com.uthsorgo.repository.MedicationReminderRepository;
import com.uthsorgo.repository.PatientMedicationRepository;
import com.uthsorgo.service.MedicationReminderService;
import com.uthsorgo.service.MedicationAdherenceService;
import com.uthsorgo.user.PatientUser;
import com.uthsorgo.user.repository.PatientUserRepository;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/patients/{patientId}/medication-reminders")
@RequiredArgsConstructor
@Tag(name = "Medication Reminders", description = "View scheduled medication reminders")
public class MedicationReminderController {

    private final MedicationReminderRepository reminderRepository;
    private final PatientMedicationRepository medicationRepository;
    private final PatientUserRepository patientRepository;
    private final MedicationReminderService medicationReminderService;
    private final MedicationAdherenceService adherenceService;

    @GetMapping
    @Operation(summary = "List reminders in time range (times flexible; defaults to all active)")
    public ResponseEntity<List<MedicationReminder>> listReminders(
            @PathVariable UUID patientId,
            @RequestParam(required = false) String start,
            @RequestParam(required = false) String end) {
        try {
            if (start != null && end != null) {
                // Support both HH:mm[:ss] and ISO datetime strings by extracting time portion
                LocalTime s = parseToLocalTime(start);
                LocalTime e = parseToLocalTime(end);
                if (s != null && e != null) {
                    List<MedicationReminder> list = reminderRepository.findForPatientBetween(patientId, s, e);
                    return ResponseEntity.ok(list);
                }
            }
        } catch (Exception ignored) {}
        // Fallback: return all active reminders for this patient
        return ResponseEntity.ok(medicationReminderService.getTodaysSchedule(patientId));
    }

    private LocalTime parseToLocalTime(String value) {
        try {
            if (value == null) return null;
            String v = value;
            int tIdx = v.indexOf('T');
            if (tIdx > -1) {
                v = v.substring(tIdx + 1);
            }
            // trim timezone or date suffixes
            int zIdx = v.indexOf('Z');
            if (zIdx > -1) v = v.substring(0, zIdx);
            int plusIdx = v.indexOf('+');
            if (plusIdx > -1) v = v.substring(0, plusIdx);
            int spaceIdx = v.indexOf(' ');
            if (spaceIdx > -1) v = v.substring(0, spaceIdx);
            if (v.length() == 5) v = v + ":00";
            return LocalTime.parse(v);
        } catch (Exception e) {
            return null;
        }
    }

    @JsonNaming(PropertyNamingStrategies.SnakeCaseStrategy.class)
    public record CreateReminderRequest(UUID medicationId, String scheduledTime, String timeOfDay,
            Boolean isActive, Integer[] daysOfWeek) {
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('PATIENT','ADMIN')")
    @Operation(summary = "Create a medication reminder for a patient")
    public ResponseEntity<MedicationReminder> createReminder(
            @PathVariable UUID patientId,
            @RequestBody CreateReminderRequest body) {
        PatientUser patient = patientRepository.findById(patientId)
                .orElseThrow(() -> new IllegalArgumentException("Patient not found"));
        UUID medId = body.medicationId();
        PatientMedication medication = medicationRepository.findById(medId)
                .orElseThrow(() -> new IllegalArgumentException("Medication not found"));

        // Parse scheduled time as LocalTime (e.g., HH:mm:ss)
        LocalTime scheduled = LocalTime.parse(body.scheduledTime());

        MedicationReminder saved = reminderRepository.save(MedicationReminder.builder()
                .patient(patient)
                .medication(medication)
                .scheduledTime(scheduled)
                .timeOfDay(body.timeOfDay() == null ? "custom" : body.timeOfDay())
                .isActive(Boolean.TRUE.equals(body.isActive()))
                .daysOfWeek(body.daysOfWeek() != null ? body.daysOfWeek() : new Integer[]{1, 2, 3, 4, 5, 6, 7})
                .build());
        return ResponseEntity.ok(saved);
    }

    @DeleteMapping("/{reminderId}")
    @PreAuthorize("permitAll()")
    @Operation(summary = "Delete a medication reminder")
    public ResponseEntity<Void> deleteReminder(
            @PathVariable UUID patientId,
            @PathVariable UUID reminderId) {
        // Optional: verify ownership by patientId
        reminderRepository.deleteById(reminderId);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/bulk-disable")
    @PreAuthorize("permitAll()")
    @Operation(summary = "Disable all reminders for a medication for this patient")
    public ResponseEntity<Integer> bulkDisable(
            @PathVariable UUID patientId,
            @RequestParam(name = "medication_id", required = false) UUID medicationIdSnake,
            @RequestParam(name = "medicationId", required = false) UUID medicationIdCamel) {
        UUID medId = medicationIdSnake != null ? medicationIdSnake : medicationIdCamel;
        int updated = reminderRepository.disableAllForMedication(patientId, medId);
        return ResponseEntity.ok(updated);
    }

    @GetMapping("/by-medication")
    @PreAuthorize("permitAll()")
    @Operation(summary = "List all reminders for a specific medication")
    public ResponseEntity<List<MedicationReminder>> byMedication(
            @PathVariable UUID patientId,
            @RequestParam(name = "medication_id", required = false) UUID medicationIdSnake,
            @RequestParam(name = "medicationId", required = false) UUID medicationIdCamel) {
        UUID medId = medicationIdSnake != null ? medicationIdSnake : medicationIdCamel;
        return ResponseEntity.ok(reminderRepository.findByPatientAndMedication(patientId, medId));
    }

    @GetMapping("/today")
    @PreAuthorize("permitAll()")
    @Operation(summary = "Get today's medication schedule for a patient")
    @Transactional(readOnly = true)
    public ResponseEntity<List<MedicationReminder>> getTodaysSchedule(@PathVariable UUID patientId) {
        List<MedicationReminder> todaysSchedule = medicationReminderService.getTodaysSchedule(patientId);
        return ResponseEntity.ok(todaysSchedule);
    }

    @GetMapping("/debug")
    @PreAuthorize("permitAll()")
    @Operation(summary = "Debug endpoint to check patient data")
    @Transactional(readOnly = true)
    public ResponseEntity<java.util.Map<String, Object>> debugPatientData(@PathVariable UUID patientId) {
        java.util.Map<String, Object> debugInfo = new java.util.HashMap<>();
        
        // Check if patient exists
        boolean patientExists = patientRepository.existsById(patientId);
        debugInfo.put("patientExists", patientExists);
        
        // Get all reminders for this patient
        List<MedicationReminder> allReminders = reminderRepository.findAllForPatient(patientId);
        debugInfo.put("totalReminders", allReminders.size());
        
        // Get active reminders
        List<MedicationReminder> activeReminders = reminderRepository.findTodaysScheduleForPatient(patientId);
        debugInfo.put("activeReminders", activeReminders.size());
        
        // Get today's day of week
        int todayDow = java.time.LocalDate.now().getDayOfWeek().getValue();
        debugInfo.put("todayDayOfWeek", todayDow);
        
        // Get medications for this patient
        List<com.uthsorgo.entity.PatientMedication> medications = medicationRepository.findByPatientId(patientId);
        debugInfo.put("totalMedications", medications.size());
        
        return ResponseEntity.ok(debugInfo);
    }

    @JsonNaming(PropertyNamingStrategies.SnakeCaseStrategy.class)
    public record ToggleRequest(Boolean isActive) {
    }

    @PatchMapping("/{reminderId}")
    @PreAuthorize("permitAll()")
    @Operation(summary = "Toggle a single reminder's active state")
    public ResponseEntity<Void> toggleReminder(
            @PathVariable UUID patientId,
            @PathVariable UUID reminderId,
            @RequestBody ToggleRequest body) {
        var r = reminderRepository.findById(reminderId).orElseThrow();
        r.setIsActive(Boolean.TRUE.equals(body.isActive()));
        reminderRepository.save(r);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/{reminderId}/mark-taken")
    @PreAuthorize("permitAll()")
    @Operation(summary = "Mark a medication as taken")
    public ResponseEntity<Void> markMedicationTaken(
            @PathVariable UUID patientId,
            @PathVariable UUID reminderId,
            @RequestBody(required = false) java.util.Map<String, Object> body) {
        String notes = null;
        if (body != null && body.get("notes") != null) {
            notes = String.valueOf(body.get("notes"));
        }
        adherenceService.markMedicationTaken(reminderId, patientId, notes);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/{reminderId}/mark-missed")
    @PreAuthorize("permitAll()")
    @Operation(summary = "Mark a medication as missed")
    public ResponseEntity<Void> markMedicationMissed(
            @PathVariable UUID patientId,
            @PathVariable UUID reminderId,
            @RequestBody(required = false) java.util.Map<String, Object> body) {
        String notes = null;
        if (body != null && body.get("notes") != null) {
            notes = String.valueOf(body.get("notes"));
        }
        adherenceService.markMedicationMissed(reminderId, patientId, notes);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/adherence")
    @PreAuthorize("permitAll()")
    @Operation(summary = "Get medication adherence statistics")
    public ResponseEntity<MedicationAdherenceService.AdherenceStats> getAdherenceStats(
            @PathVariable UUID patientId,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate) {
        LocalDate start = startDate != null ? startDate : LocalDate.now().minusDays(30);
        LocalDate end = endDate != null ? endDate : LocalDate.now();
        
        MedicationAdherenceService.AdherenceStats stats = adherenceService.getAdherenceStats(patientId, start, end);
        return ResponseEntity.ok(stats);
    }

    @GetMapping("/today-log")
    @PreAuthorize("permitAll()")
    @Operation(summary = "Get today's medication log")
    public ResponseEntity<List<com.uthsorgo.service.MedicationAdherenceService.MedicationLogItem>> getTodaysMedicationLog(
            @PathVariable UUID patientId) {
        var log = adherenceService.getTodaysMedicationLog(patientId);
        return ResponseEntity.ok(log);
    }

    @GetMapping("/missed")
    @PreAuthorize("permitAll()")
    @Operation(summary = "Get missed medications")
    public ResponseEntity<List<com.uthsorgo.service.MedicationAdherenceService.MedicationLogItem>> getMissedMedications(
            @PathVariable UUID patientId) {
        var missed = adherenceService.getMissedMedications(patientId);
        return ResponseEntity.ok(missed);
    }

    @GetMapping("/notification-history")
    @PreAuthorize("permitAll()")
    @Operation(summary = "Get notification history for medication reminders")
    public ResponseEntity<List<com.uthsorgo.entity.NotificationsDeliveryLog>> getNotificationHistory(
            @PathVariable UUID patientId,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate) {
        LocalDate start = startDate != null ? startDate : LocalDate.now().minusDays(7);
        LocalDate end = endDate != null ? endDate : LocalDate.now();
        
        List<com.uthsorgo.entity.NotificationsDeliveryLog> history = 
            adherenceService.getNotificationHistory(patientId, start, end);
        return ResponseEntity.ok(history);
    }
}
