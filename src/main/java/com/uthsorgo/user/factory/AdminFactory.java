package com.uthsorgo.user.factory;

import com.uthsorgo.user.AdminUser;
import com.uthsorgo.user.User;
import java.util.Map;
import java.util.UUID;

/**
 * Concrete Creator for Admin User in Factory Method Pattern
 * Creates AdminUser instances with admin-specific logic
 */
public class AdminFactory extends UserFactory {
    
    /**
     * Factory Method implementation for creating AdminUser
     * Implements createUser() with admin-specific logic
     * @param userData Map containing admin data
     * @return AdminUser instance
     */
    @Override
    public User createUser(Map<String, String> userData) {
        // Generate unique user ID
        String userId = UUID.randomUUID().toString();
        
        // Extract admin-specific data
        String email = userData.get("email");
        String name = userData.get("name");
        String adminLevel = userData.getOrDefault("adminLevel", "STANDARD");
        String systemAccess = userData.getOrDefault("systemAccess", "LIMITED");
        
        // Validate admin-specific requirements
        if (!validateAdminData(userData)) {
            throw new IllegalArgumentException("Invalid admin data provided");
        }
        
        // Create and return AdminUser instance
        return new AdminUser(userId, email, name, adminLevel, systemAccess);
    }
    
    /**
     * Admin-specific data validation
     * @param userData Map containing admin data to validate
     * @return Boolean indicating validation success
     */
    private Boolean validateAdminData(Map<String, String> userData) {
        // TODO: Implement admin-specific validation logic
        // - Validate admin level against approved levels
        // - Check system access permissions
        // - Verify admin authorization credentials
        // - Validate elevated security requirements
        
        // Basic validation for now
        if (!userData.containsKey("email") || !userData.containsKey("name")) {
            return false;
        }
        
        // Admin level validation
        String adminLevel = userData.get("adminLevel");
        if (adminLevel != null) {
            String[] validLevels = {"STANDARD", "SENIOR", "SUPER"};
            boolean isValidLevel = false;
            for (String level : validLevels) {
                if (level.equals(adminLevel)) {
                    isValidLevel = true;
                    break;
                }
            }
            if (!isValidLevel) {
                return false;
            }
        }
        
        return true;
    }
}