package com.uthsorgo.debug;

import com.uthsorgo.user.dto.PatientProfileResponse;
import com.uthsorgo.user.dto.PatientProfileUpdateRequest;
import com.uthsorgo.user.enums.BloodType;
import com.uthsorgo.user.enums.Gender;
import com.uthsorgo.user.service.PatientProfileService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.time.LocalDate;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

/**
 * Debug controller for testing patient profile data without authentication.
 * This should be removed in production.
 */
@RestController
@RequestMapping("/api/v1/debug")
@RequiredArgsConstructor
@Slf4j
public class DebugController {

    private final PatientProfileService patientProfileService;

    /**
     * Test endpoint to verify API is working.
     */
    @GetMapping("/test")
    public Map<String, Object> testEndpoint() {
        return Map.of(
            "status", "OK",
            "message", "Debug controller is working",
            "timestamp", System.currentTimeMillis()
        );
    }
    
    /**
     * Test endpoint to verify patient profile data structure with string values.
     */
    @GetMapping("/patient-profile-test")
    public Map<String, Object> patientProfileTest() {
        // Create a sample patient profile with all fields for testing frontend mapping
        Map<String, Object> result = new HashMap<>();
        result.put("id", UUID.randomUUID());
        result.put("name", "Test Patient");
        result.put("email", "test@example.com");
        result.put("phone", "1234567890");
        result.put("role", "PATIENT");
        result.put("isActive", true);
        result.put("createdAt", Instant.now());
        result.put("dateOfBirth", LocalDate.of(1990, 1, 15));
        result.put("age", 33);
        result.put("gender", "FEMALE");
        result.put("bloodType", "B_POSITIVE");
        result.put("allergies", List.of("Penicillin", "Dust"));
        result.put("height", 170);
        result.put("weight", 65);
        result.put("occupation", "Software Engineer");
        result.put("maritalStatus", "Single");
        result.put("address", "123 Test Street, Test City");
        result.put("emergencyContact", "{\"name\":\"Emergency Contact\",\"email\":\"emergency@example.com\",\"phone\":\"9876543210\"}");
        result.put("medicalHistory", "{\"surgeries\":[\"Appendectomy - 2015\"],\"conditions\":[\"Asthma\"],\"medications\":[\"Ventolin\"]}");
        
        return result;
    }
    
    /**
     * Test endpoint to verify patient profile data structure with enum objects.
     */
    @GetMapping("/patient-profile-test-enums")
    public Map<String, Object> patientProfileTestWithEnums() {
        // Create a sample patient profile with enum objects for testing frontend mapping
        Map<String, Object> result = new HashMap<>();
        result.put("id", UUID.randomUUID());
        result.put("name", "Test Patient With Enums");
        result.put("email", "test-enums@example.com");
        result.put("phone", "1234567890");
        result.put("role", "PATIENT");
        result.put("isActive", true);
        result.put("createdAt", Instant.now());
        result.put("dateOfBirth", LocalDate.of(1990, 1, 15));
        result.put("age", 33);
        result.put("gender", Gender.FEMALE);
        result.put("bloodType", BloodType.B_POSITIVE);
        result.put("allergies", List.of("Penicillin", "Dust"));
        result.put("height", 170);
        result.put("weight", 65);
        result.put("occupation", "Software Engineer");
        result.put("maritalStatus", "Single");
        result.put("address", "123 Test Street, Test City");
        result.put("emergencyContact", "{\"name\":\"Emergency Contact\",\"email\":\"emergency@example.com\",\"phone\":\"9876543210\"}");
        result.put("medicalHistory", "{\"surgeries\":[\"Appendectomy - 2015\"],\"conditions\":[\"Asthma\"],\"medications\":[\"Ventolin\"]}");
        
        return result;
    }

    /**
     * Get patient profile by ID without authentication (for debugging only).
     */
    @GetMapping("/patient-profiles/{userId}")
    public Object getPatientProfileDebug(@PathVariable String userId) {
        log.info("Debug: Getting patient profile for user ID: {}", userId);
        
        try {
            UUID uuid = UUID.fromString(userId);
            var result = patientProfileService.getPatientProfile(uuid);
            log.info("Debug: Service returned: {}", result.isPresent() ? "Present" : "Empty");
            
            if (result.isPresent()) {
                var profile = result.get();
                log.info("Debug: Profile data - ID: {}, Name: {}, Email: {}, Gender: {}, BloodType: {}", 
                    profile.getId(), profile.getName(), profile.getEmail(), profile.getGender(), profile.getBloodType());
                log.info("Debug: Emergency Contact: {}", profile.getEmergencyContact());
                log.info("Debug: Medical History: {}", profile.getMedicalHistory());
            }
            
            return result.orElse(null);
        } catch (Exception e) {
            log.error("Debug: Error getting patient profile", e);
            return Map.of("error", e.getMessage(), "type", e.getClass().getSimpleName());
        }
    }

    /**
     * Test patient profile update without authentication (for debugging only).
     */
    @PutMapping("/patient-profiles/{userId}")
    public Object updatePatientProfileDebug(@PathVariable String userId, @RequestBody Map<String, Object> requestData) {
        log.info("Debug: Updating patient profile for user ID: {} with data: {}", userId, requestData);
        
        try {
            UUID uuid = UUID.fromString(userId);
            
            // Create a test PatientProfileUpdateRequest from the request data
            var updateRequest = PatientProfileUpdateRequest.builder()
                .name((String) requestData.get("name"))
                .phone((String) requestData.get("phone"))
                .dateOfBirth(requestData.get("dateOfBirth") != null ? 
                    LocalDate.parse((String) requestData.get("dateOfBirth")) : null)
                .gender(requestData.get("gender") != null ? 
                    Gender.valueOf((String) requestData.get("gender")) : null)
                .bloodType(requestData.get("bloodType") != null ? 
                    BloodType.valueOf((String) requestData.get("bloodType")) : null)
                .allergies((List<String>) requestData.get("allergies"))
                .height(requestData.get("height") != null ? 
                    ((Number) requestData.get("height")).intValue() : null)
                .weight(requestData.get("weight") != null ? 
                    ((Number) requestData.get("weight")).intValue() : null)
                .occupation((String) requestData.get("occupation"))
                .maritalStatus((String) requestData.get("maritalStatus"))
                .address((String) requestData.get("address"))
                .build();
            
            log.info("Debug: Created update request with allergies: {}", updateRequest.getAllergies());
            
            // Test the update
            var result = patientProfileService.updatePatientProfile(uuid, updateRequest);
            log.info("Debug: Update result: {}", result.isPresent() ? "Success" : "Failed");
            
            if (result.isPresent()) {
                return result.get();
            } else {
                return Map.of("error", "Update failed", "message", "No result returned");
            }
        } catch (Exception e) {
            log.error("Debug: Error updating patient profile", e);
            return Map.of("error", e.getMessage(), "type", e.getClass().getSimpleName(), "details", e.getStackTrace()[0].toString());
        }
    }
}
