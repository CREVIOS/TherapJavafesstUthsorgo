package com.uthsorgo.controller;

import com.uthsorgo.entity.MedicationReminder;
import com.uthsorgo.entity.PatientMedication;
import com.uthsorgo.repository.MedicationReminderRepository;
import com.uthsorgo.repository.PatientMedicationRepository;
import com.uthsorgo.service.MedicationReminderService;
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

import java.time.OffsetTime;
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

    @GetMapping
    // Permit GET as per SecurityConfig patient GET allowance
    @Operation(summary = "List reminders in time range")
    public ResponseEntity<List<MedicationReminder>> listReminders(
            @PathVariable UUID patientId,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.TIME) OffsetTime start,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.TIME) OffsetTime end) {
        List<MedicationReminder> list = reminderRepository.findForPatientBetween(patientId, start, end);
        return ResponseEntity.ok(list);
    }

    public record CreateReminderRequest(UUID medicationId, UUID medication_id, String scheduledTime, String timeOfDay,
            Boolean reminderActive, Integer[] daysOfWeek) {
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('PATIENT','ADMIN')")
    @Operation(summary = "Create a medication reminder for a patient")
    public ResponseEntity<MedicationReminder> createReminder(
            @PathVariable UUID patientId,
            @RequestBody CreateReminderRequest body) {
        PatientUser patient = patientRepository.findById(patientId)
                .orElseThrow(() -> new IllegalArgumentException("Patient not found"));
        UUID medId = body.medicationId() != null ? body.medicationId() : body.medication_id();
        PatientMedication medication = medicationRepository.findById(medId)
                .orElseThrow(() -> new IllegalArgumentException("Medication not found"));

        // Parse scheduled time as timetz (e.g., HH:mm:ss+ZZ:ZZ) and attach today's date
        OffsetTime ot = OffsetTime.parse(body.scheduledTime());
        OffsetTime scheduled = ot;

        MedicationReminder saved = reminderRepository.save(MedicationReminder.builder()
                .patient(patient)
                .medication(medication)
                .scheduledTime(scheduled)
                .timeOfDay(body.timeOfDay() == null ? "custom" : body.timeOfDay())
                .reminderActive(Boolean.TRUE.equals(body.reminderActive()))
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
            @RequestParam UUID medicationId) {
        int updated = reminderRepository.disableAllForMedication(patientId, medicationId);
        return ResponseEntity.ok(updated);
    }

    @GetMapping("/by-medication")
    @PreAuthorize("permitAll()")
    @Operation(summary = "List all reminders for a specific medication")
    public ResponseEntity<List<MedicationReminder>> byMedication(
            @PathVariable UUID patientId,
            @RequestParam UUID medicationId) {
        return ResponseEntity.ok(reminderRepository.findByPatientAndMedication(patientId, medicationId));
    }

    @GetMapping("/today")
    @PreAuthorize("permitAll()")
    @Operation(summary = "Get today's medication schedule for a patient")
    @Transactional(readOnly = true)
    public ResponseEntity<List<MedicationReminder>> getTodaysSchedule(@PathVariable UUID patientId) {
        List<MedicationReminder> todaysSchedule = medicationReminderService.getTodaysSchedule(patientId);
        return ResponseEntity.ok(todaysSchedule);
    }

    public record ToggleRequest(Boolean reminderActive) {
    }

    @PatchMapping("/{reminderId}")
    @PreAuthorize("permitAll()")
    @Operation(summary = "Toggle a single reminder's active state")
    public ResponseEntity<Void> toggleReminder(
            @PathVariable UUID patientId,
            @PathVariable UUID reminderId,
            @RequestBody ToggleRequest body) {
        var r = reminderRepository.findById(reminderId).orElseThrow();
        r.setReminderActive(Boolean.TRUE.equals(body.reminderActive()));
        reminderRepository.save(r);
        return ResponseEntity.noContent().build();
    }
}
