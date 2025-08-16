package com.uthsorgo.profile.builder;

import com.uthsorgo.profile.PatientProfile;
import com.uthsorgo.profile.models.*;
import java.util.List;
import java.util.UUID;

/**
 * Concrete Builder for Basic Patient Profile
 * Creates minimal profile for quick registration
 * Required Steps: setBasicInfo() only
 * Use Case: Emergency registration, quick onboarding
 */
public class BasicProfileBuilder implements ProfileBuilder {
    
    private PatientProfile profile;
    
    // Constructor
    public BasicProfileBuilder() {
        this.profile = new PatientProfile();
    }
    
    @Override
    public ProfileBuilder setBasicInfo(String name, String email, String phone) {
        // Create BasicInfo with minimal required information
        BasicInfo basicInfo = new BasicInfo(
            name, 
            email, 
            phone, 
            null, // dateOfBirth - optional for basic profile
            "", // gender - optional for basic profile
            "" // address - optional for basic profile
        );
        
        profile.setBasicInfo(basicInfo);
        return this;
    }
    
    @Override
    public ProfileBuilder setMedicalHistory(List<String> conditions, List<String> allergies) {
        // Optional for basic profile - create empty medical history if called
        MedicalHistory medicalHistory = new MedicalHistory(conditions, allergies, null, null, "");
        profile.setMedicalHistory(medicalHistory);
        return this;
    }
    
    @Override
    public ProfileBuilder setCulturalPreferences(String language, String religion) {
        // Optional for basic profile - create minimal cultural info if called
        CulturalInfo culturalInfo = new CulturalInfo(language, religion, null, false, false, "");
        profile.setCulturalPreferences(culturalInfo);
        return this;
    }
    
    @Override
    public ProfileBuilder setEmergencyContacts(List<EmergencyInfo.Contact> contacts) {
        // Optional for basic profile - create emergency info if called
        EmergencyInfo emergencyInfo = new EmergencyInfo(contacts, "", null, "", "");
        profile.setEmergencyContacts(emergencyInfo);
        return this;
    }
    
    @Override
    public ProfileBuilder setHealthMetrics(Double height, Double weight, String vitals) {
        // Optional for basic profile - create basic health metrics if called
        HealthMetrics healthMetrics = new HealthMetrics(height, weight, "", null, null, "");
        profile.setHealthMetrics(healthMetrics);
        return this;
    }
    
    @Override
    public PatientProfile build() {
        // Validate that basic profile has minimum required information
        if (profile.getBasicInfo() == null) {
            throw new IllegalStateException("Basic profile requires at least basic information");
        }
        
        // Generate profile ID
        profile.setProfileId("BASIC-" + UUID.randomUUID().toString());
        
        // Validate the profile
        if (!profile.validateProfile()) {
            throw new IllegalStateException("Basic profile validation failed");
        }
        
        // Mark as complete for basic profile level
        profile.setComplete(true);
        
        PatientProfile result = profile;
        reset(); // Reset for potential reuse
        return result;
    }
    
    @Override
    public void reset() {
        this.profile = new PatientProfile();
    }
}