package com.uthsorgo.user;

import com.uthsorgo.user.enums.UserRole;

/**
 * Concrete Product for Provider User in Factory Method Pattern
 * Represents healthcare providers in the Uthsorgo Healthcare Platform
 */
public class ProviderUser implements User {
    
    private final String userId;
    private final String email;
    private final String name;
    private final UserRole role;
    private final Boolean isActive;
    
    // Additional Provider-specific attributes
    private final String licenseNumber;
    private final String specialization;
    private final Boolean isVerified;
    
    // Constructor
    public ProviderUser(String userId, String email, String name, String licenseNumber, 
                       String specialization, Boolean isVerified) {
        this.userId = userId;
        this.email = email;
        this.name = name;
        this.role = UserRole.PROVIDER;
        this.isActive = true;
        this.licenseNumber = licenseNumber;
        this.specialization = specialization;
        this.isVerified = isVerified;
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
    
    // Provider-specific getters
    public String getLicenseNumber() {
        return licenseNumber;
    }
    
    public String getSpecialization() {
        return specialization;
    }
    
    public Boolean getIsVerified() {
        return isVerified;
    }
    
    // Implemented interface methods
    @Override
    public Boolean validateCredentials() {
        // Provider-specific credential validation logic
        // TODO: Implement provider credential validation including license verification
        return true;
    }
    
    @Override
    public void login() {
        // Provider-specific login logic
        // TODO: Implement provider login with session initialization
    }
    
    // Provider-specific methods
    public void reviewPatient() {
        // TODO: Implement patient review functionality
        // Accesses patient cases and medical data
    }
    
    public void prescribeMeds() {
        // TODO: Implement medication prescription functionality
        // Only available if provider is verified
        if (!isVerified) {
            throw new IllegalStateException("Provider must be verified to prescribe medications");
        }
    }
}