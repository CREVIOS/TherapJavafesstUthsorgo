package com.uthsorgo.user.factory;

import com.uthsorgo.user.PatientUser;
import com.uthsorgo.user.User;
import java.util.Map;
import java.util.UUID;

/**
 * Concrete Creator for Patient User in Factory Method Pattern
 * Creates PatientUser instances with patient-specific logic
 */
public class PatientFactory extends UserFactory {

    /**
     * Factory Method implementation for creating PatientUser
     * Implements createUser() with patient-specific logic
     * 
     * @param userData Map containing patient data
     * @return PatientUser instance
     */
    @Override
    public User createUser(Map<String, String> userData) {
        // Generate unique user ID
        String userId = UUID.randomUUID().toString();

        // Extract patient-specific data
        String email = userData.get("email");
        String name = userData.get("name");
        String emergencyContact = userData.getOrDefault("emergencyContact", "");
        String healthProfile = userData.getOrDefault("healthProfile", "");

        // Validate patient-specific requirements
        if (!validatePatientData(userData)) {
            throw new IllegalArgumentException("Invalid patient data provided");
        }

        // Create and return PatientUser instance using builder
        return PatientUser.builder()
                .id(UUID.fromString(userId))
                .email(email)
                .name(name)
                .role(com.uthsorgo.user.enums.UserRole.PATIENT)
                .emergencyContact(emergencyContact)
                .healthProfile(healthProfile)
                .isActive(true)
                .build();
    }

    /**
     * Patient-specific data validation
     * 
     * @param userData Map containing patient data to validate
     * @return Boolean indicating validation success
     */
    private Boolean validatePatientData(Map<String, String> userData) {
        // TODO: Implement patient-specific validation logic
        // - Validate emergency contact format
        // - Check health profile constraints
        // - Verify patient eligibility criteria

        // Basic validation for now
        return userData.containsKey("email") && userData.containsKey("name");
    }
}