package com.uthsorgo.user;

import com.uthsorgo.user.enums.UserRole;

/**
 * Concrete Product for Patient User in Factory Method Pattern
 * Represents patients in the Uthsorgo Healthcare Platform
 */
public class PatientUser implements User {
    
    private final String userId;
    private final String email;
    private final String name;
    private final UserRole role;
    private final Boolean isActive;
    
    // Additional Patient-specific attributes
    private final String emergencyContact;
    private final String healthProfile;
    
    // Constructor
    public PatientUser(String userId, String email, String name, String emergencyContact, String healthProfile) {
        this.userId = userId;
        this.email = email;
        this.name = name;
        this.role = UserRole.PATIENT;
        this.isActive = true;
        this.emergencyContact = emergencyContact;
        this.healthProfile = healthProfile;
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
    
    // Patient-specific getters
    public String getEmergencyContact() {
        return emergencyContact;
    }
    
    public String getHealthProfile() {
        return healthProfile;
    }
    
    // Implemented interface methods
    @Override
    public Boolean validateCredentials() {
        // Patient-specific credential validation logic
        // TODO: Implement patient credential validation
        return true;
    }
    
    
    @Override
    public void login() {
        // Patient-specific login logic
        // TODO: Implement patient login with session initialization
    }
    
    // Patient-specific methods
    public void bookAppointment() {
        // TODO: Implement appointment booking functionality
        // Interfaces with telemedicine coordination system
    }
    
    public void uploadHealthData() {
        // TODO: Implement health data upload functionality
        // Integrates with health monitoring system
    }
}