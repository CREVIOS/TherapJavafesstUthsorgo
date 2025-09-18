package com.uthsorgo.controller;

import com.uthsorgo.entity.HealthPlan;
import com.uthsorgo.service.HealthPlanService;
import com.uthsorgo.user.PatientUser;
import com.uthsorgo.user.ProviderUser;
import com.uthsorgo.user.repository.PatientUserRepository;
import com.uthsorgo.user.repository.ProviderUserRepository;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/health-plans")
@RequiredArgsConstructor
@Tag(name = "Health Plans", description = "Manage patient health plans")
public class HealthPlanController {

    private final HealthPlanService service;
    private final PatientUserRepository patientRepo;
    private final ProviderUserRepository providerRepo;

    @GetMapping("/patient/{patientId}/active")
    @PreAuthorize("permitAll()")
    @Operation(summary = "List only active health plans for a patient")
    public ResponseEntity<List<HealthPlan>> listActiveByPatient(@PathVariable UUID patientId) {
        List<HealthPlan> plans = service.listActiveByPatient(patientId);
        return ResponseEntity.ok(plans);
    }

    @GetMapping("/patient/{patientId}")
    @PreAuthorize("permitAll()")
    @Operation(summary = "List all health plans for a patient")
    public ResponseEntity<List<HealthPlan>> listByPatient(@PathVariable UUID patientId,
            @RequestParam(name = "activeOnly", required = false, defaultValue = "false") boolean activeOnly) {
        List<HealthPlan> plans = activeOnly ? service.listActiveByPatient(patientId) : service.listByPatient(patientId);
        return ResponseEntity.ok(plans);
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('PROVIDER','ADMIN')")
    @Operation(summary = "Create a new health plan")
    public ResponseEntity<HealthPlan> create(@RequestBody CreateRequest req) {
        PatientUser patient = patientRepo.findById(req.patientId())
                .orElseThrow(() -> new IllegalArgumentException("Patient not found"));
        ProviderUser creator = null;
        if (req.createdBy() != null) {
            creator = providerRepo.findById(req.createdBy())
                    .orElseThrow(() -> new IllegalArgumentException("Provider not found"));
        }

        HealthPlan plan = HealthPlan.builder()
                .patient(patient)
                .planName(req.planName())
                .dietaryPlan(req.dietaryPlan())
                .exercisePlan(req.exercisePlan())
                .monitoringSchedule(req.monitoringSchedule())
                .createdBy(creator)
                .isActive(req.isActive() == null ? Boolean.TRUE : req.isActive())
                .build();
        return ResponseEntity.ok(service.create(plan));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('PROVIDER','ADMIN')")
    @Operation(summary = "Update an existing health plan")
    public ResponseEntity<HealthPlan> update(@PathVariable UUID id, @RequestBody UpdateRequest req) {
        HealthPlan plan = service.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Health plan not found"));
        if (req.planName() != null)
            plan.setPlanName(req.planName());
        if (req.dietaryPlan() != null)
            plan.setDietaryPlan(req.dietaryPlan());
        if (req.exercisePlan() != null)
            plan.setExercisePlan(req.exercisePlan());
        if (req.monitoringSchedule() != null)
            plan.setMonitoringSchedule(req.monitoringSchedule());
        if (req.isActive() != null)
            plan.setIsActive(req.isActive());
        return ResponseEntity.ok(service.update(plan));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('PROVIDER','ADMIN')")
    @Operation(summary = "Delete a health plan")
    public ResponseEntity<Void> delete(@PathVariable UUID id) {
        service.delete(id);
        return ResponseEntity.noContent().build();
    }

    public record CreateRequest(
            @NotNull UUID patientId,
            @NotBlank String planName,
            Map<String, Object> dietaryPlan,
            Map<String, Object> exercisePlan,
            Map<String, Object> monitoringSchedule,
            UUID createdBy,
            Boolean isActive) {
    }

    public record UpdateRequest(
            String planName,
            Map<String, Object> dietaryPlan,
            Map<String, Object> exercisePlan,
            Map<String, Object> monitoringSchedule,
            Boolean isActive) {
    }
}
