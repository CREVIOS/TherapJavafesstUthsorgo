package com.uthsorgo.controller;

import com.fasterxml.jackson.databind.PropertyNamingStrategies;
import com.fasterxml.jackson.databind.annotation.JsonNaming;
import com.uthsorgo.entity.PatientMedication;
import com.uthsorgo.entity.ConsultationRecord;
import com.uthsorgo.service.MedicationService;
import com.uthsorgo.user.PatientUser;
import com.uthsorgo.user.ProviderUser;
import com.uthsorgo.user.repository.PatientUserRepository;
import com.uthsorgo.user.repository.ProviderUserRepository;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/patients/{patientId}/medications")
@RequiredArgsConstructor
@Tag(name = "Medications", description = "Manage patient medications")
public class MedicationController {

    private final MedicationService medicationService;
    private final PatientUserRepository patientRepo;
    private final ProviderUserRepository providerRepo;
    private final com.uthsorgo.repository.ConsultationRecordRepository consultationRecordRepository;

    @GetMapping
    @PreAuthorize("permitAll()")
    @Operation(summary = "List all medications for a patient")
    public ResponseEntity<List<MedicationResponse>> listAll(@PathVariable UUID patientId) {
        PatientUser patient = patientRepo.findById(patientId)
                .orElseThrow(() -> new IllegalArgumentException("Patient not found"));
        List<MedicationResponse> result = medicationService.getActiveMedications(patient).stream()
                .map(MedicationResponse::from)
                .toList();
        return ResponseEntity.ok(result);
    }

    @GetMapping("/active")
    @PreAuthorize("permitAll()")
    @Operation(summary = "List currently active medications for a patient")
    public ResponseEntity<List<MedicationResponse>> listActive(@PathVariable UUID patientId) {
        List<MedicationResponse> result = medicationService.getCurrentlyActiveMedications(patientId).stream()
                .map(MedicationResponse::from)
                .toList();
        return ResponseEntity.ok(result);
    }

    @PostMapping
    @PreAuthorize("permitAll()")
    @Operation(summary = "Create a new medication for a patient")
    public ResponseEntity<MedicationResponse> create(@PathVariable UUID patientId,
            @Valid @RequestBody MedicationRequest body) {
        PatientUser patient = patientRepo.findById(patientId)
                .orElseThrow(() -> new IllegalArgumentException("Patient not found"));
        if (body.prescribedBy() == null) {
            throw new IllegalArgumentException("Prescribing provider is required");
        }
        ProviderUser provider = providerRepo.findById(body.prescribedBy())
                .orElseThrow(() -> new IllegalArgumentException("Provider not found"));
        ConsultationRecord consultation = null;
        if (body.consultationId() != null) {
            consultation = consultationRecordRepository.findById(body.consultationId())
                    .orElseThrow(() -> new IllegalArgumentException("Consultation not found"));
        }

        PatientMedication med = PatientMedication.builder()
                .patient(patient)
                .medicationName(body.medicationName())
                .dosage(body.dosage())
                .frequency(body.frequency())
                .prescribedBy(provider)
                .consultation(consultation)
                .startDate(body.startDate())
                .endDate(body.endDate())
                .notes(body.notes())
                .morningTime(body.morningTime())
                .afternoonTime(body.afternoonTime())
                .nightTime(body.nightTime())
                .frequencyPerDay(body.frequencyPerDay() == null ? 1 : body.frequencyPerDay())
                .reminderEnabled(body.reminderEnabled() == null ? Boolean.TRUE : body.reminderEnabled())
                .build();
        PatientMedication saved = medicationService.createMedication(med);
        return ResponseEntity.ok(MedicationResponse.from(saved));
    }

    @PutMapping("/{medicationId}")
    @PreAuthorize("permitAll()")
    @Operation(summary = "Update an existing medication")
    public ResponseEntity<MedicationResponse> update(@PathVariable UUID patientId,
            @PathVariable UUID medicationId,
            @Valid @RequestBody MedicationUpdateRequest body) {
        PatientMedication med = medicationService.findById(medicationId)
                .orElseThrow(() -> new IllegalArgumentException("Medication not found"));
        if (body.medicationName() != null)
            med.setMedicationName(body.medicationName());
        if (body.dosage() != null)
            med.setDosage(body.dosage());
        if (body.frequency() != null)
            med.setFrequency(body.frequency());
        if (body.startDate() != null)
            med.setStartDate(body.startDate());
        if (body.endDate() != null)
            med.setEndDate(body.endDate());
        if (body.notes() != null)
            med.setNotes(body.notes());
        if (body.isActive() != null)
            med.setIsActive(body.isActive());
        if (body.morningTime() != null)
            med.setMorningTime(body.morningTime());
        if (body.afternoonTime() != null)
            med.setAfternoonTime(body.afternoonTime());
        if (body.nightTime() != null)
            med.setNightTime(body.nightTime());
        if (body.frequencyPerDay() != null)
            med.setFrequencyPerDay(body.frequencyPerDay());
        if (body.reminderEnabled() != null)
            med.setReminderEnabled(body.reminderEnabled());
        PatientMedication saved = medicationService.updateMedication(med);
        return ResponseEntity.ok(MedicationResponse.from(saved));
    }

    @PostMapping("/{medicationId}/discontinue")
    @PreAuthorize("permitAll()")
    @Operation(summary = "Discontinue a medication (mark inactive and set end date)")
    public ResponseEntity<Void> discontinue(@PathVariable UUID patientId,
            @PathVariable UUID medicationId) {
        medicationService.discontinueMedication(medicationId);
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/{medicationId}")
    @PreAuthorize("permitAll()")
    @Operation(summary = "Delete a medication")
    public ResponseEntity<Void> delete(@PathVariable UUID patientId,
            @PathVariable UUID medicationId) {
        medicationService.deleteMedication(medicationId);
        return ResponseEntity.noContent().build();
    }

    @JsonNaming(PropertyNamingStrategies.SnakeCaseStrategy.class)
    public record MedicationRequest(
            String medicationName,
            String dosage,
            String frequency,
            UUID prescribedBy,
            UUID consultationId,
            LocalDate startDate,
            LocalDate endDate,
            String notes,
            LocalTime morningTime,
            LocalTime afternoonTime,
            LocalTime nightTime,
            Integer frequencyPerDay,
            Boolean reminderEnabled) {
    }

    @JsonNaming(PropertyNamingStrategies.SnakeCaseStrategy.class)
    public record MedicationUpdateRequest(
            String medicationName,
            String dosage,
            String frequency,
            LocalDate startDate,
            LocalDate endDate,
            Boolean isActive,
            String notes,
            LocalTime morningTime,
            LocalTime afternoonTime,
            LocalTime nightTime,
            Integer frequencyPerDay,
            Boolean reminderEnabled) {
    }

    @JsonNaming(PropertyNamingStrategies.SnakeCaseStrategy.class)
    public record MedicationResponse(
            UUID id,
            String medicationName,
            String dosage,
            String frequency,
            LocalDate startDate,
            LocalDate endDate,
            boolean isActive,
            String notes,
            String prescribedBy,
            LocalTime morningTime,
            LocalTime afternoonTime,
            LocalTime nightTime,
            Integer frequencyPerDay,
            Boolean reminderEnabled,
            UUID consultationId) {
        public static MedicationResponse from(PatientMedication m) {
            String providerName;
            try {
                providerName = m.getPrescribedBy() != null ? String.valueOf(m.getPrescribedBy().getName()) : null;
            } catch (Exception ex) {
                providerName = null;
            }
            return new MedicationResponse(
                    m.getId(),
                    m.getMedicationName(),
                    m.getDosage(),
                    m.getFrequency(),
                    m.getStartDate(),
                    m.getEndDate(),
                    Boolean.TRUE.equals(m.getIsActive()),
                    m.getNotes(),
                    providerName,
                    m.getMorningTime(),
                    m.getAfternoonTime(),
                    m.getNightTime(),
                    m.getFrequencyPerDay(),
                    m.getReminderEnabled(),
                    m.getConsultation() != null ? m.getConsultation().getId() : null);
        }
    }
}
