package com.uthsorgo.profile.builder;

import com.uthsorgo.profile.PatientProfile;
import com.uthsorgo.profile.models.*;
import java.util.List;
import java.util.UUID;

/**
 * Concrete Builder for Emergency Patient Profile
 * Creates profile focused on emergency response
 * Required Steps: setBasicInfo() + setEmergencyContacts()
 * Use Case: Emergency department registration, crisis situations
 */
public class EmergencyProfileBuilder implements ProfileBuilder {
    
    private PatientProfile profile;
    
    // Constructor
    public EmergencyProfileBuilder() {
        this.profile = new PatientProfile();
    }
    
    @Override
    public ProfileBuilder setBasicInfo(String name, String email, String phone) {
        // Create BasicInfo focused on emergency identification
        BasicInfo basicInfo = new BasicInfo(
            name, 
            email, 
            phone, 
            null, // dateOfBirth - optional for emergency
            "", // gender - optional for emergency
            "" // address - optional for emergency
        );
        
        profile.setBasicInfo(basicInfo);
        return this;
    }
    
    @Override
    public ProfileBuilder setMedicalHistory(List<String> conditions, List<String> allergies) {
        // Focus on critical medical information for emergency response
        MedicalHistory medicalHistory = new MedicalHistory();
        
        // Only set critical information
        if (conditions != null) {
            medicalHistory.setConditions(conditions);
        }
        if (allergies != null) {
            medicalHistory.setAllergies(allergies);
        }
        
        profile.setMedicalHistory(medicalHistory);
        return this;
    }
    
    @Override
    public ProfileBuilder setCulturalPreferences(String language, String religion) {
        // Minimal cultural info relevant for emergency care
        CulturalInfo culturalInfo = new CulturalInfo();
        culturalInfo.setPreferredLanguage(language != null ? language : "Bengali");
        culturalInfo.setReligion(religion != null ? religion : "");
        
        profile.setCulturalPreferences(culturalInfo);
        return this;
    }
    
    @Override
    public ProfileBuilder setEmergencyContacts(List<EmergencyInfo.Contact> contacts) {
        // Emergency contacts are critical for emergency profile
        if (contacts == null || contacts.isEmpty()) {
            throw new IllegalArgumentException("Emergency profile requires at least one emergency contact");
        }
        
        EmergencyInfo emergencyInfo = new EmergencyInfo();
        emergencyInfo.setEmergencyContacts(contacts);
        
        profile.setEmergencyContacts(emergencyInfo);
        return this;
    }
    
    /**
     * Extended method for critical emergency information
     * @param contacts List of emergency contacts
     * @param bloodType Patient's blood type (critical for emergency)
     * @param criticalAllergies List of life-threatening allergies
     * @param emergencyMedicalConditions Critical medical conditions
     * @return ProfileBuilder instance for method chaining
     */
    public ProfileBuilder setCriticalEmergencyInfo(List<EmergencyInfo.Contact> contacts, String bloodType, 
                                                  List<String> criticalAllergies, String emergencyMedicalConditions) {
        if (contacts == null || contacts.isEmpty()) {
            throw new IllegalArgumentException("Emergency profile requires at least one emergency contact");
        }
        
        EmergencyInfo emergencyInfo = new EmergencyInfo();
        emergencyInfo.setEmergencyContacts(contacts);
        emergencyInfo.setBloodType(bloodType != null ? bloodType : "");
        emergencyInfo.setCriticalAllergies(criticalAllergies);
        emergencyInfo.setEmergencyMedicalConditions(emergencyMedicalConditions != null ? emergencyMedicalConditions : "");
        
        profile.setEmergencyContacts(emergencyInfo);
        return this;
    }
    
    @Override
    public ProfileBuilder setHealthMetrics(Double height, Double weight, String vitals) {
        // Minimal health metrics relevant for emergency care
        HealthMetrics healthMetrics = new HealthMetrics();
        
        if (height != null) healthMetrics.setHeight(height);
        if (weight != null) healthMetrics.setWeight(weight);
        
        // Parse vitals if provided
        if (vitals != null && !vitals.trim().isEmpty()) {
            // TODO: Parse vitals string and set appropriate values
            // For now, just store as blood pressure
            healthMetrics.setBloodPressure(vitals);
        }
        
        profile.setHealthMetrics(healthMetrics);
        return this;
    }
    
    /**
     * Extended method for emergency-relevant health metrics
     * @param height Patient's height
     * @param weight Patient's weight
     * @param bloodPressure Current blood pressure
     * @param bloodType Blood type (critical for emergency)
     * @return ProfileBuilder instance for method chaining
     */
    public ProfileBuilder setEmergencyHealthMetrics(Double height, Double weight, String bloodPressure, String bloodType) {
        HealthMetrics healthMetrics = new HealthMetrics();
        
        if (height != null) healthMetrics.setHeight(height);
        if (weight != null) healthMetrics.setWeight(weight);
        if (bloodPressure != null) healthMetrics.setBloodPressure(bloodPressure);
        if (bloodType != null) healthMetrics.setBloodType(bloodType);
        
        profile.setHealthMetrics(healthMetrics);
        return this;
    }
    
    @Override
    public PatientProfile build() {
        // Validate that emergency profile has minimum required components
        if (profile.getBasicInfo() == null) {
            throw new IllegalStateException("Emergency profile requires basic information");
        }
        
        if (profile.getEmergencyContacts() == null || 
            profile.getEmergencyContacts().getEmergencyContacts().isEmpty()) {
            throw new IllegalStateException("Emergency profile requires at least one emergency contact");
        }
        
        // Generate profile ID with emergency prefix
        profile.setProfileId("EMERGENCY-" + UUID.randomUUID().toString());
        
        // Validate the profile
        if (!profile.validateProfile()) {
            throw new IllegalStateException("Emergency profile validation failed");
        }
        
        // Mark as complete for emergency profile level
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