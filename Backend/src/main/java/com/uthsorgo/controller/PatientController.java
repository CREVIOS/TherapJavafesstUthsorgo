package com.uthsorgo.controller;

import com.uthsorgo.entity.DiagnosticAssessment;
import com.uthsorgo.entity.HealthMetric;
import com.uthsorgo.entity.PatientMedication;
import com.uthsorgo.service.DiagnosticService;
import com.uthsorgo.service.HealthMetricService;
import com.uthsorgo.service.MedicationService;
import com.uthsorgo.service.EmergencyAlertService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/patients")
@RequiredArgsConstructor
@Tag(name = "Patients", description = "Patient dashboard data")
public class PatientController {

    private final MedicationService medicationService;
    private final DiagnosticService diagnosticService;
    private final HealthMetricService healthMetricService;
    private final EmergencyAlertService emergencyAlertService;

    @GetMapping("/{patientId}/medications/active")
    @PreAuthorize("permitAll()")
    @Operation(summary = "Active medications for patient")
    @Transactional(readOnly = true)
    public ResponseEntity<List<MedicationDTO>> getActiveMedications(@PathVariable UUID patientId) {
        List<MedicationDTO> result = medicationService.getCurrentlyActiveMedications(patientId)
                .stream()
                .map(m -> new MedicationDTO(
                        m.getId(),
                        m.getMedicationName(),
                        m.getDosage(),
                        m.getFrequency(),
                        m.getStartDate(),
                        m.getEndDate(),
                        Boolean.TRUE.equals(m.getIsActive()),
                        m.getNotes(),
                        safeProviderName(m)))
                .toList();
        return ResponseEntity.ok(result);
    }

    private String safeProviderName(PatientMedication m) {
        try {
            return m.getPrescribedBy() != null ? String.valueOf(m.getPrescribedBy().getName()) : null;
        } catch (Exception ex) {
            return null;
        }
    }

    public static record MedicationDTO(
            UUID id,
            String medicationName,
            String dosage,
            String frequency,
            java.time.LocalDate startDate,
            java.time.LocalDate endDate,
            boolean isActive,
            String notes,
            String prescribedBy) {
    }

    @GetMapping("/{patientId}/diagnostics")
    @PreAuthorize("permitAll()")
    @Operation(summary = "Diagnostics for patient")
    public ResponseEntity<List<DiagnosticAssessment>> getDiagnostics(@PathVariable UUID patientId) {
        return ResponseEntity.ok(diagnosticService.getPatientDiagnostics(patientId));
    }

    @GetMapping("/{patientId}/metrics/recent")
    @PreAuthorize("permitAll()")
    @Operation(summary = "Recent health metrics for patient (last 72h)")
    public ResponseEntity<List<HealthMetric>> getRecentMetrics(@PathVariable UUID patientId,
            @RequestParam(defaultValue = "72") int hours) {
        return ResponseEntity.ok(healthMetricService.getRecentPatientMetrics(patientId, hours));
    }

    @GetMapping("/{patientId}/alerts/count")
    @PreAuthorize("permitAll()")
    @Operation(summary = "Active alert count for patient")
    public ResponseEntity<Long> getAlertCount(@PathVariable UUID patientId) {
        return ResponseEntity.ok(emergencyAlertService.countActiveAlertsForPatient(patientId));
    }
}
