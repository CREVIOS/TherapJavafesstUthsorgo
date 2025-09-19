package com.uthsorgo.controller;

import com.uthsorgo.service.MedicationReminderService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Controller for testing the medication reminder functionality.
 * This is only for development/testing purposes.
 */
@RestController
@RequestMapping("/api/medication-reminders/test")
@RequiredArgsConstructor
@Tag(name = "Medication Reminders Test", description = "Test endpoints for medication reminders")
@SecurityRequirement(name = "bearerAuth")
public class MedicationReminderTestController {

    private final MedicationReminderService medicationReminderService;

    /**
     * Test endpoint to manually trigger the medication reminder processing.
     * This is useful for testing the reminder functionality without waiting for the scheduled task.
     */
    @PostMapping("/process")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Manually trigger medication reminder processing (Admin only)")
    public ResponseEntity<String> triggerReminderProcessing() {
        medicationReminderService.processReminderNotifications();
        return ResponseEntity.ok("Medication reminder processing triggered successfully");
    }
}
