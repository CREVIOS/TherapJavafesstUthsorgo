package com.uthsorgo.user.factory;

import com.uthsorgo.user.ProviderUser;
import com.uthsorgo.user.User;
import java.util.Map;
import java.util.UUID;

/**
 * Concrete Creator for Provider User in Factory Method Pattern
 * Creates ProviderUser instances with provider-specific logic
 */
public class ProviderFactory extends UserFactory {

    /**
     * Factory Method implementation for creating ProviderUser
     * Implements createUser() with provider-specific logic
     * 
     * @param userData Map containing provider data
     * @return ProviderUser instance
     */
    @Override
    public User createUser(Map<String, String> userData) {
        // Generate unique user ID
        String userId = UUID.randomUUID().toString();

        // Extract provider-specific data
        String email = userData.get("email");
        String name = userData.get("name");
        String licenseNumber = userData.getOrDefault("licenseNumber", "");
        String specialization = userData.getOrDefault("specialization", "General Practice");
        Boolean isVerified = "true".equalsIgnoreCase(userData.getOrDefault("isVerified", "false"));

        // Validate provider-specific requirements
        if (!validateProviderData(userData)) {
            throw new IllegalArgumentException("Invalid provider data provided");
        }

        // Create and return ProviderUser instance using builder
        return ProviderUser.builder()
                .id(UUID.fromString(userId))
                .email(email)
                .name(name)
                .role(com.uthsorgo.user.enums.UserRole.PROVIDER)
                .specialization(specialization)
                .licenseNumber(licenseNumber)
                .isActive(true)
                .build();
    }

    /**
     * Provider-specific data validation
     * 
     * @param userData Map containing provider data to validate
     * @return Boolean indicating validation success
     */
    private Boolean validateProviderData(Map<String, String> userData) {
        // TODO: Implement provider-specific validation logic
        // - Validate license number format
        // - Check specialization against approved list
        // - Verify provider credentials with medical board
        // - Validate professional qualifications

        // Basic validation for now
        if (!userData.containsKey("email") || !userData.containsKey("name")) {
            return false;
        }

        // License number is required for providers
        if (!userData.containsKey("licenseNumber") || userData.get("licenseNumber").trim().isEmpty()) {
            return false;
        }

        return true;
    }
}