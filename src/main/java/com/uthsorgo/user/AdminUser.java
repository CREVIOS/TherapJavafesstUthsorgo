package com.uthsorgo.user;

import com.uthsorgo.user.enums.UserRole;

/**
 * Concrete Product for Admin User in Factory Method Pattern
 * Represents administrators in the Uthsorgo Healthcare Platform
 */
public class AdminUser implements User {
    
    private final String userId;
    private final String email;
    private final String name;
    private final UserRole role;
    private final Boolean isActive;
    
    // Additional Admin-specific attributes
    private final String adminLevel;
    private final String systemAccess;
    
    // Constructor
    public AdminUser(String userId, String email, String name, String adminLevel, String systemAccess) {
        this.userId = userId;
        this.email = email;
        this.name = name;
        this.role = UserRole.ADMIN;
        this.isActive = true;
        this.adminLevel = adminLevel;
        this.systemAccess = systemAccess;
    }
    
    // Getters for essential attributes
    @Override
    public String getUserId() {
        return userId;
    }
    
    @Override
    public String getEmail() {
        return email;
    }
    
    @Override
    public String getName() {
        return name;
    }
    
    @Override
    public UserRole getRole() {
        return role;
    }
    
    @Override
    public Boolean getIsActive() {
        return isActive;
    }
    
    // Admin-specific getters
    public String getAdminLevel() {
        return adminLevel;
    }
    
    public String getSystemAccess() {
        return systemAccess;
    }
    
    // Implemented interface methods
    @Override
    public Boolean validateCredentials() {
        // Admin-specific credential validation logic
        // TODO: Implement admin credential validation with elevated security
        return true;
    }
    
    
    @Override
    public void login() {
        // Admin-specific login logic
        // TODO: Implement admin login with session initialization and audit logging
    }
    
    
    public void viewAnalytics() {
        // TODO: Implement analytics viewing functionality
        // System analytics and monitoring access
    }
}