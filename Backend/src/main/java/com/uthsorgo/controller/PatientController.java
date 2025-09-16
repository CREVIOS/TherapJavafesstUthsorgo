package com.uthsorgo.controller;

import com.uthsorgo.entity.DiagnosticAssessment;
import com.uthsorgo.entity.HealthMetric;
import com.uthsorgo.service.DiagnosticService;
import com.uthsorgo.service.HealthMetricService;
import com.uthsorgo.service.MedicationService;
import com.uthsorgo.service.EmergencyAlertService;
import com.uthsorgo.user.PatientUser;
import com.uthsorgo.user.enums.UserRole;
import com.uthsorgo.user.dto.UserResponse;
import com.uthsorgo.user.service.UserService;
import com.uthsorgo.user.mapper.UserMapper;
import com.uthsorgo.user.dto.PatientProfileResponse;
import com.uthsorgo.user.mapper.PatientMapper;
import com.uthsorgo.user.repository.PatientUserRepository;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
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
    private final UserService userService;
    private final UserMapper userMapper;
    private final PatientUserRepository patientUserRepository;
    private final PatientMapper patientMapper;

    @GetMapping
    @PreAuthorize("permitAll()")
    @Operation(summary = "List patients (providers/admins)")
    public ResponseEntity<Page<PatientProfileResponse>> listPatients(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(defaultValue = "createdAt") String sortBy,
            @RequestParam(defaultValue = "desc") String sortDir) {
        Sort sort = Sort.by(Sort.Direction.fromString(sortDir), sortBy);
        Pageable pageable = PageRequest.of(page, size, sort);
        Page<PatientProfileResponse> result = patientUserRepository.findByIsActiveTrue(pageable)
                .map(patientMapper::toResponse);
        return ResponseEntity.ok(result);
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
