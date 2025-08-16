package com.uthsorgo.profile.builder;

import com.uthsorgo.profile.PatientProfile;
import com.uthsorgo.profile.models.*;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

/**
 * Concrete Builder for Detailed Patient Profile
 * Creates comprehensive profile for full healthcare access
 * Required Steps: All builder methods
 * Use Case: Complete patient onboarding, provider consultations
 */
public class DetailedProfileBuilder implements ProfileBuilder {
    
    private PatientProfile profile;
    
    // Constructor
    public DetailedProfileBuilder() {
        this.profile = new PatientProfile();
    }
    
    @Override
    public ProfileBuilder setBasicInfo(String name, String email, String phone) {
        // Create comprehensive BasicInfo for detailed profile
        BasicInfo basicInfo = new BasicInfo(
            name, 
            email, 
            phone, 
            null, // Will be set through additional method
            "", // Will be set through additional method
            "" // Will be set through additional method
        );
        
        profile.setBasicInfo(basicInfo);
        return this;
    }
    
    /**
     * Extended method for detailed basic info
     * @param name Patient's full name
     * @param email Patient's email address
     * @param phone Patient's phone number
     * @param dateOfBirth Patient's date of birth
     * @param gender Patient's gender
     * @param address Patient's address
     * @return ProfileBuilder instance for method chaining
     */
    public ProfileBuilder setDetailedBasicInfo(String name, String email, String phone, 
                                              LocalDate dateOfBirth, String gender, String address) {
        BasicInfo basicInfo = new BasicInfo(name, email, phone, dateOfBirth, gender, address);
        profile.setBasicInfo(basicInfo);
        return this;
    }
    
    @Override
    public ProfileBuilder setMedicalHistory(List<String> conditions, List<String> allergies) {
        // Create comprehensive medical history
        MedicalHistory medicalHistory = new MedicalHistory(conditions, allergies, null, null, "");
        profile.setMedicalHistory(medicalHistory);
        return this;
    }
    
    /**
     * Extended method for comprehensive medical history
     * @param conditions List of medical conditions
     * @param allergies List of known allergies
     * @param currentMedications List of current medications
     * @param surgicalHistory List of surgical procedures
     * @param familyHistory Family medical history
     * @return ProfileBuilder instance for method chaining
     */
    public ProfileBuilder setComprehensiveMedicalHistory(List<String> conditions, List<String> allergies, 
                                                        List<String> currentMedications, List<String> surgicalHistory, 
                                                        String familyHistory) {
        MedicalHistory medicalHistory = new MedicalHistory(conditions, allergies, currentMedications, 
                                                          surgicalHistory, familyHistory);
        profile.setMedicalHistory(medicalHistory);
        return this;
    }
    
    @Override
    public ProfileBuilder setCulturalPreferences(String language, String religion) {
        // Create basic cultural preferences
        CulturalInfo culturalInfo = new CulturalInfo(language, religion, null, false, false, "");
        profile.setCulturalPreferences(culturalInfo);
        return this;
    }
    
    /**
     * Extended method for comprehensive cultural preferences
     * @param language Preferred language
     * @param religion Religious preferences
     * @param dietaryRestrictions List of dietary restrictions
     * @param prayerTimeConsideration Whether prayer times should be considered
     * @param ramadanAdaptation Whether Ramadan adaptations are needed
     * @param culturalNotes Additional cultural notes
     * @return ProfileBuilder instance for method chaining
     */
    public ProfileBuilder setComprehensiveCulturalPreferences(String language, String religion, 
                                                             List<String> dietaryRestrictions, 
                                                             boolean prayerTimeConsideration, 
                                                             boolean ramadanAdaptation, 
                                                             String culturalNotes) {
        CulturalInfo culturalInfo = new CulturalInfo(language, religion, dietaryRestrictions, 
                                                    prayerTimeConsideration, ramadanAdaptation, culturalNotes);
        profile.setCulturalPreferences(culturalInfo);
        return this;
    }
    
    @Override
    public ProfileBuilder setEmergencyContacts(List<EmergencyInfo.Contact> contacts) {
        // Create basic emergency info
        EmergencyInfo emergencyInfo = new EmergencyInfo(contacts, "", null, "", "");
        profile.setEmergencyContacts(emergencyInfo);
        return this;
    }
    
    /**
     * Extended method for comprehensive emergency information
     * @param contacts List of emergency contacts
     * @param bloodType Patient's blood type
     * @param criticalAllergies List of critical allergies
     * @param emergencyMedicalConditions Emergency medical conditions
     * @param emergencyInstructions Special emergency instructions
     * @return ProfileBuilder instance for method chaining
     */
    public ProfileBuilder setComprehensiveEmergencyInfo(List<EmergencyInfo.Contact> contacts, String bloodType, 
                                                       List<String> criticalAllergies, String emergencyMedicalConditions, 
                                                       String emergencyInstructions) {
        EmergencyInfo emergencyInfo = new EmergencyInfo(contacts, bloodType, criticalAllergies, 
                                                       emergencyMedicalConditions, emergencyInstructions);
        profile.setEmergencyContacts(emergencyInfo);
        return this;
    }
    
    @Override
    public ProfileBuilder setHealthMetrics(Double height, Double weight, String vitals) {
        // Create basic health metrics
        HealthMetrics healthMetrics = new HealthMetrics(height, weight, "", null, null, "");
        profile.setHealthMetrics(healthMetrics);
        return this;
    }
    
    /**
     * Extended method for comprehensive health metrics
     * @param height Patient's height in cm
     * @param weight Patient's weight in kg
     * @param bloodPressure Blood pressure reading
     * @param heartRate Heart rate
     * @param temperature Body temperature
     * @param bloodType Blood type
     * @return ProfileBuilder instance for method chaining
     */
    public ProfileBuilder setComprehensiveHealthMetrics(Double height, Double weight, String bloodPressure, 
                                                       Integer heartRate, Double temperature, String bloodType) {
        HealthMetrics healthMetrics = new HealthMetrics(height, weight, bloodPressure, heartRate, temperature, bloodType);
        profile.setHealthMetrics(healthMetrics);
        return this;
    }
    
    @Override
    public PatientProfile build() {
        // Validate that detailed profile has all required components
        if (profile.getBasicInfo() == null || 
            profile.getMedicalHistory() == null || 
            profile.getCulturalPreferences() == null || 
            profile.getEmergencyContacts() == null || 
            profile.getHealthMetrics() == null) {
            throw new IllegalStateException("Detailed profile requires all components to be set");
        }
        
        // Generate profile ID
        profile.setProfileId("DETAILED-" + UUID.randomUUID().toString());
        
        // Validate the profile
        if (!profile.validateProfile()) {
            throw new IllegalStateException("Detailed profile validation failed");
        }
        
        // Mark as complete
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