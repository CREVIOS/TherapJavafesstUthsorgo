package com.uthsorgo.profile;

import com.uthsorgo.profile.models.*;
import java.util.ArrayList;
import java.util.List;

/**
 * Product class for Patient Profile Builder Pattern
 * Represents a complete patient profile with all components
 */
public class PatientProfile {
    
    private BasicInfo basicInfo;
    private MedicalHistory medicalHistory;
    private CulturalInfo culturalPreferences;
    private EmergencyInfo emergencyContacts;
    private HealthMetrics healthMetrics;
    private String profileId;
    private boolean isComplete;
    
    // Constructor
    public PatientProfile() {
        this.profileId = "";
        this.isComplete = false;
    }
    
    // Getters and Setters
    public BasicInfo getBasicInfo() {
        return basicInfo;
    }
    
    public void setBasicInfo(BasicInfo basicInfo) {
        this.basicInfo = basicInfo;
    }
    
    public MedicalHistory getMedicalHistory() {
        return medicalHistory;
    }
    
    public void setMedicalHistory(MedicalHistory medicalHistory) {
        this.medicalHistory = medicalHistory;
    }
    
    public CulturalInfo getCulturalPreferences() {
        return culturalPreferences;
    }
    
    public void setCulturalPreferences(CulturalInfo culturalPreferences) {
        this.culturalPreferences = culturalPreferences;
    }
    
    public EmergencyInfo getEmergencyContacts() {
        return emergencyContacts;
    }
    
    public void setEmergencyContacts(EmergencyInfo emergencyContacts) {
        this.emergencyContacts = emergencyContacts;
    }
    
    public HealthMetrics getHealthMetrics() {
        return healthMetrics;
    }
    
    public void setHealthMetrics(HealthMetrics healthMetrics) {
        this.healthMetrics = healthMetrics;
    }
    
    public String getProfileId() {
        return profileId;
    }
    
    public void setProfileId(String profileId) {
        this.profileId = profileId;
    }
    
    public boolean isComplete() {
        return isComplete;
    }
    
    public void setComplete(boolean complete) {
        isComplete = complete;
    }
    
    // Core Methods defined in the design
    
    /**
     * Returns formatted profile summary for display
     * Usage: Healthcare provider dashboard, patient app interface
     * @return Formatted profile summary string
     */
    public String getProfileSummary() {
        // TODO: Implement profile summary generation
        return "Profile summary for patient: " + (basicInfo != null ? basicInfo.getName() : "Unknown");
    }
    
    /**
     * Ensures profile completeness and data consistency
     * Used before profile activation and provider matching
     * @return Boolean indicating profile validation success
     */
    public Boolean validateProfile() {
        // TODO: Implement profile validation logic
        // - Check required fields completeness
        // - Validate data consistency
        // - Ensure minimum profile requirements
        
        if (basicInfo == null) {
            return false;
        }
        
        // Basic validation - at least basic info should be present
        return basicInfo.getName() != null && !basicInfo.getName().trim().isEmpty() &&
               basicInfo.getEmail() != null && !basicInfo.getEmail().trim().isEmpty();
    }
    
    /**
     * Creates provider-specific view with relevant medical information
     * Filters sensitive data based on provider permissions
     * @return ProviderView with filtered profile data
     */
    public ProviderView exportForProvider() {
        // TODO: Implement provider view generation with security filtering
        // - Filter sensitive personal information
        // - Include medically relevant cultural information
        // - Provide emergency contact summary
        // - Calculate profile completeness percentage
        
        List<String> relevantCulturalInfo = new ArrayList<>();
        if (culturalPreferences != null) {
            relevantCulturalInfo.add("Language: " + culturalPreferences.getPreferredLanguage());
            if (culturalPreferences.isPrayerTimeConsideration()) {
                relevantCulturalInfo.add("Prayer time consideration required");
            }
            if (culturalPreferences.isRamadanAdaptation()) {
                relevantCulturalInfo.add("Ramadan adaptation required");
            }
        }
        
        String emergencyContactSummary = "";
        if (emergencyContacts != null && !emergencyContacts.getEmergencyContacts().isEmpty()) {
            emergencyContactSummary = emergencyContacts.getEmergencyContacts().size() + " emergency contacts available";
        }
        
        String profileCompleteness = calculateProfileCompleteness();
        
        return new ProviderView(profileId, basicInfo, medicalHistory, healthMetrics, 
                               relevantCulturalInfo, emergencyContactSummary, profileCompleteness);
    }
    
    // Helper method to calculate profile completeness
    private String calculateProfileCompleteness() {
        int totalComponents = 5;
        int completedComponents = 0;
        
        if (basicInfo != null) completedComponents++;
        if (medicalHistory != null) completedComponents++;
        if (culturalPreferences != null) completedComponents++;
        if (emergencyContacts != null) completedComponents++;
        if (healthMetrics != null) completedComponents++;
        
        int percentage = (completedComponents * 100) / totalComponents;
        return percentage + "% complete";
    }
}