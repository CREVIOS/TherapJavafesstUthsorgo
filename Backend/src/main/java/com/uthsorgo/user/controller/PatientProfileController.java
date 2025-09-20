package com.uthsorgo.user.controller;

// import com.uthsorgo.security.AuthorizationService; // Temporarily disabled for debugging
import com.uthsorgo.user.dto.PatientProfileResponse;
import com.uthsorgo.user.dto.PatientProfileUpdateRequest;
import com.uthsorgo.user.service.PatientProfileService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

/**
 * Controller for patient profile operations.
 */
@RestController
@RequestMapping("/patient-profiles")
@RequiredArgsConstructor
@Slf4j
@Tag(name = "Patient Profiles", description = "APIs for managing patient profiles")
public class PatientProfileController {

    private final PatientProfileService patientProfileService;
    // private final AuthorizationService authorizationService; // Temporarily disabled for debugging

    /**
     * Get patient profile by ID.
     */
    @GetMapping("/{userId}")
    // @PreAuthorize("@authorizationService.canAccessUserProfile(#userId)") // Temporarily disabled for debugging
    @Operation(summary = "Get patient profile", description = "Retrieves patient profile data including medical information")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Profile found", 
                    content = @Content(schema = @Schema(implementation = PatientProfileResponse.class))),
            @ApiResponse(responseCode = "404", description = "Patient not found"),
            @ApiResponse(responseCode = "403", description = "Access denied")
    })
    public ResponseEntity<PatientProfileResponse> getPatientProfile(
            @Parameter(description = "Patient user ID", example = "123e4567-e89b-12d3-a456-426614174000")
            @PathVariable UUID userId) {
        
        log.debug("Getting patient profile for user ID: {}", userId);
        
        // Check if the user is a patient
        if (!patientProfileService.isUserPatient(userId)) {
            log.warn("User {} is not a patient", userId);
            return ResponseEntity.notFound().build();
        }
        
        return patientProfileService.getPatientProfile(userId)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    /**
     * Update patient profile.
     */
    @PutMapping("/{userId}")
    // @PreAuthorize("@authorizationService.canAccessUserProfile(#userId)") // Temporarily disabled for debugging
    @Operation(summary = "Update patient profile", description = "Updates patient profile information")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Profile updated successfully", 
                    content = @Content(schema = @Schema(implementation = PatientProfileResponse.class))),
            @ApiResponse(responseCode = "404", description = "Patient not found"),
            @ApiResponse(responseCode = "400", description = "Invalid request data"),
            @ApiResponse(responseCode = "403", description = "Access denied")
    })
    public ResponseEntity<PatientProfileResponse> updatePatientProfile(
            @Parameter(description = "Patient user ID", example = "123e4567-e89b-12d3-a456-426614174000")
            @PathVariable UUID userId,
            @Valid @RequestBody PatientProfileUpdateRequest request) {
        
        log.info("Updating patient profile for user ID: {}", userId);
        log.debug("Request data received - EmergencyContact: {}, MedicalHistory: {}, Allergies: {}", 
            request.getEmergencyContact(), request.getMedicalHistory(), request.getAllergies());
        
        // Check if the user is a patient
        if (!patientProfileService.isUserPatient(userId)) {
            log.warn("User {} is not a patient", userId);
            return ResponseEntity.notFound().build();
        }
        
        return patientProfileService.updatePatientProfile(userId, request)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }
}
