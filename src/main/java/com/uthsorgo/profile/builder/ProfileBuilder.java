package com.uthsorgo.profile.builder;

import com.uthsorgo.profile.PatientProfile;
import com.uthsorgo.profile.models.*;
import java.util.List;

/**
 * Builder Interface for Patient Profile Builder Pattern
 * Defines the contract for building PatientProfile objects step-by-step
 */
public interface ProfileBuilder {
    
    /**
     * Sets essential patient identification information
     * Email format, phone number format validation
     * @param name Patient's full name
     * @param email Patient's email address
     * @param phone Patient's phone number
     * @return ProfileBuilder instance for method chaining
     */
    ProfileBuilder setBasicInfo(String name, String email, String phone);
    
    /**
     * Configures patient medical background
     * Links with medication management for drug interactions
     * @param conditions List of medical conditions
     * @param allergies List of known allergies
     * @return ProfileBuilder instance for method chaining
     */
    ProfileBuilder setMedicalHistory(List<String> conditions, List<String> allergies);
    
    /**
     * Sets Bangladesh-specific cultural considerations
     * Bengali language preference, Islamic/Hindu practices
     * @param language Preferred language for communication
     * @param religion Religious preferences
     * @return ProfileBuilder instance for method chaining
     */
    ProfileBuilder setCulturalPreferences(String language, String religion);
    
    /**
     * Configures emergency notification system
     * Links with Emergency Response Management
     * @param contacts List of emergency contacts
     * @return ProfileBuilder instance for method chaining
     */
    ProfileBuilder setEmergencyContacts(List<EmergencyInfo.Contact> contacts);
    
    /**
     * Sets physical measurements and baseline health data
     * @param height Patient's height in cm
     * @param weight Patient's weight in kg
     * @param vitals Map of vital signs and measurements
     * @return ProfileBuilder instance for method chaining
     */
    ProfileBuilder setHealthMetrics(Double height, Double weight, String vitals);
    
    /**
     * Constructs final PatientProfile object
     * Ensures minimum required information is present
     * @return Complete PatientProfile instance
     */
    PatientProfile build();
    
    /**
     * Clears builder state for reuse
     * Enables builder object reuse for multiple profile creation
     */
    void reset();
}