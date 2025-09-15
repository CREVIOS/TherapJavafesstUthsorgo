package com.uthsorgo.controller;

import com.uthsorgo.entity.DiagnosticAssessment;
import com.uthsorgo.service.DiagnosticService;
import com.uthsorgo.service.EmergencyAlertService;
import com.uthsorgo.repository.PatientMedicationRepository;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/provider-dashboard")
@RequiredArgsConstructor
@Tag(name = "Provider Dashboard", description = "Aggregates data for doctor dashboard")
public class ProviderDashboardController {

    private final DiagnosticService diagnosticService;
    private final EmergencyAlertService emergencyAlertService;
    private final PatientMedicationRepository medicationRepository;

    @GetMapping("/{providerId}/diagnostics/recent")
    @PreAuthorize("permitAll()")
    @Operation(summary = "Recent diagnostics reviewed by provider")
    public ResponseEntity<List<DiagnosticAssessment>> getRecentDiagnostics(@PathVariable UUID providerId) {
        return ResponseEntity.ok(diagnosticService.getRecentReviewedByProvider(providerId, 10));
    }

    @GetMapping("/stats/medications/active")
    @PreAuthorize("permitAll()")
    @Operation(summary = "Count of active medications across patients")
    public ResponseEntity<Long> getActiveMedicationCount() {
        Long count = medicationRepository.countAllActive();
        return ResponseEntity.ok(count != null ? count : 0L);
    }

    @GetMapping("/stats/alerts/critical")
    @PreAuthorize("permitAll()")
    @Operation(summary = "Count of active critical alerts")
    public ResponseEntity<Long> getCriticalAlerts() {
        return ResponseEntity.ok(emergencyAlertService.countActiveCriticalAlerts());
    }
}


