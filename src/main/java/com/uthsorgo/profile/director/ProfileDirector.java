package com.uthsorgo.profile.director;

import com.uthsorgo.profile.PatientProfile;
import com.uthsorgo.profile.builder.ProfileBuilder;
import com.uthsorgo.profile.models.EmergencyInfo;
import java.util.List;

/**
 * Director for Patient Profile Builder Pattern
 * Orchestrates the construction of different types of patient profiles
 */
public class ProfileDirector {
    
    private ProfileBuilder builder;
    
    // Constructor
    public ProfileDirector(ProfileBuilder builder) {
        this.builder = builder;
    }
    
    /**
     * Changes the builder instance
     * @param builder New ProfileBuilder to use
     */
    public void changeBuilder(ProfileBuilder builder) {
        this.builder = builder;
    }
    
    /**
     * Orchestrates basic profile creation workflow
     * Steps: reset() → setBasicInfo() → build()
     * Use Case: Quick patient registration
     * @param name Patient's name
     * @param email Patient's email
     * @param phone Patient's phone
     * @return Basic PatientProfile instance
     */
    public PatientProfile constructBasicProfile(String name, String email, String phone) {
        builder.reset();
        builder.setBasicInfo(name, email, phone);
        return builder.build();
    }
    
    /**
     * Orchestrates comprehensive profile creation
     * Steps: All building methods in optimal sequence
     * Use Case: Complete patient onboarding
     * @param name Patient's name
     * @param email Patient's email
     * @param phone Patient's phone
     * @param conditions Medical conditions
     * @param allergies Known allergies
     * @param language Preferred language
     * @param religion Religious preferences
     * @param contacts Emergency contacts
     * @param height Patient's height
     * @param weight Patient's weight
     * @param vitals Vital signs
     * @return Detailed PatientProfile instance
     */
    public PatientProfile constructDetailedProfile(String name, String email, String phone, 
                                                  List<String> conditions, List<String> allergies,
                                                  String language, String religion,
                                                  List<EmergencyInfo.Contact> contacts,
                                                  Double height, Double weight, String vitals) {
        builder.reset();
        builder.setBasicInfo(name, email, phone);
        builder.setMedicalHistory(conditions, allergies);
        builder.setCulturalPreferences(language, religion);
        builder.setEmergencyContacts(contacts);
        builder.setHealthMetrics(height, weight, vitals);
        return builder.build();
    }
    
    /**
     * Orchestrates emergency-focused profile creation
     * Steps: Essential information for emergency response
     * Use Case: Emergency department rapid registration
     * @param name Patient's name
     * @param email Patient's email
     * @param phone Patient's phone
     * @param contacts Emergency contacts (required)
     * @return Emergency PatientProfile instance
     */
    public PatientProfile constructEmergencyProfile(String name, String email, String phone, 
                                                   List<EmergencyInfo.Contact> contacts) {
        if (contacts == null || contacts.isEmpty()) {
            throw new IllegalArgumentException("Emergency profile requires at least one emergency contact");
        }
        
        builder.reset();
        builder.setBasicInfo(name, email, phone);
        builder.setEmergencyContacts(contacts);
        return builder.build();
    }
    
    /**
     * Orchestrates emergency profile with critical medical information
     * Steps: Basic info → critical medical info → emergency contacts → build
     * Use Case: Emergency with known medical conditions
     * @param name Patient's name
     * @param email Patient's email
     * @param phone Patient's phone
     * @param criticalConditions Critical medical conditions
     * @param criticalAllergies Life-threatening allergies
     * @param contacts Emergency contacts
     * @param bloodType Blood type (critical for emergency)
     * @return Emergency PatientProfile with critical medical info
     */
    public PatientProfile constructCriticalEmergencyProfile(String name, String email, String phone,
                                                           List<String> criticalConditions, List<String> criticalAllergies,
                                                           List<EmergencyInfo.Contact> contacts, String bloodType) {
        if (contacts == null || contacts.isEmpty()) {
            throw new IllegalArgumentException("Emergency profile requires at least one emergency contact");
        }
        
        builder.reset();
        builder.setBasicInfo(name, email, phone);
        
        // Set critical medical information if available
        if (criticalConditions != null || criticalAllergies != null) {
            builder.setMedicalHistory(criticalConditions, criticalAllergies);
        }
        
        builder.setEmergencyContacts(contacts);
        
        // Set blood type if available
        if (bloodType != null && !bloodType.trim().isEmpty()) {
            builder.setHealthMetrics(null, null, "Blood Type: " + bloodType);
        }
        
        return builder.build();
    }
    
    /**
     * Orchestrates profile creation with cultural considerations
     * Focuses on Bangladesh-specific cultural requirements
     * @param name Patient's name
     * @param email Patient's email
     * @param phone Patient's phone
     * @param language Preferred language (Bengali/English)
     * @param religion Religious preferences
     * @param prayerTimeConsideration Prayer time considerations
     * @param ramadanAdaptation Ramadan adaptations needed
     * @return PatientProfile with cultural adaptations
     */
    public PatientProfile constructCulturallyAdaptedProfile(String name, String email, String phone,
                                                           String language, String religion,
                                                           boolean prayerTimeConsideration, boolean ramadanAdaptation) {
        builder.reset();
        builder.setBasicInfo(name, email, phone);
        builder.setCulturalPreferences(language, religion);
        
        // Note: For cultural adaptations like prayer time and Ramadan,
        // we would need to use DetailedProfileBuilder's extended methods
        // This is a simplified version using the interface methods
        
        return builder.build();
    }
}