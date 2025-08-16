package com.uthsorgo.medication.models;

import java.time.LocalTime;
import java.util.ArrayList;
import java.util.List;

/**
 * Model class representing cultural medication configuration
 * Prayer time and Ramadan adaptations for medication management
 */
public class CulturalMedConfig {
    
    private List<LocalTime> prayerTimes;
    private boolean ramadanAdaptation;
    private String fastingAdjustments;
    private boolean familyInvolvement;
    private String languagePreference;
    private List<String> culturalConsiderations;
    private String traditionalMedicineIntegration;
    
    // Constructor
    public CulturalMedConfig() {
        this.prayerTimes = new ArrayList<>();
        this.ramadanAdaptation = false;
        this.fastingAdjustments = "";
        this.familyInvolvement = false;
        this.languagePreference = "Bengali";
        this.culturalConsiderations = new ArrayList<>();
        this.traditionalMedicineIntegration = "";
    }
    
    public CulturalMedConfig(List<LocalTime> prayerTimes, boolean ramadanAdaptation, String fastingAdjustments,
                            boolean familyInvolvement, String languagePreference, List<String> culturalConsiderations,
                            String traditionalMedicineIntegration) {
        this.prayerTimes = prayerTimes != null ? new ArrayList<>(prayerTimes) : new ArrayList<>();
        this.ramadanAdaptation = ramadanAdaptation;
        this.fastingAdjustments = fastingAdjustments != null ? fastingAdjustments : "";
        this.familyInvolvement = familyInvolvement;
        this.languagePreference = languagePreference != null ? languagePreference : "Bengali";
        this.culturalConsiderations = culturalConsiderations != null ? new ArrayList<>(culturalConsiderations) : new ArrayList<>();
        this.traditionalMedicineIntegration = traditionalMedicineIntegration != null ? traditionalMedicineIntegration : "";
    }
    
    // Getters and Setters
    public List<LocalTime> getPrayerTimes() {
        return prayerTimes;
    }
    
    public void setPrayerTimes(List<LocalTime> prayerTimes) {
        this.prayerTimes = prayerTimes != null ? new ArrayList<>(prayerTimes) : new ArrayList<>();
    }
    
    public boolean isRamadanAdaptation() {
        return ramadanAdaptation;
    }
    
    public void setRamadanAdaptation(boolean ramadanAdaptation) {
        this.ramadanAdaptation = ramadanAdaptation;
    }
    
    public String getFastingAdjustments() {
        return fastingAdjustments;
    }
    
    public void setFastingAdjustments(String fastingAdjustments) {
        this.fastingAdjustments = fastingAdjustments != null ? fastingAdjustments : "";
    }
    
    public boolean isFamilyInvolvement() {
        return familyInvolvement;
    }
    
    public void setFamilyInvolvement(boolean familyInvolvement) {
        this.familyInvolvement = familyInvolvement;
    }
    
    public String getLanguagePreference() {
        return languagePreference;
    }
    
    public void setLanguagePreference(String languagePreference) {
        this.languagePreference = languagePreference != null ? languagePreference : "Bengali";
    }
    
    public List<String> getCulturalConsiderations() {
        return culturalConsiderations;
    }
    
    public void setCulturalConsiderations(List<String> culturalConsiderations) {
        this.culturalConsiderations = culturalConsiderations != null ? new ArrayList<>(culturalConsiderations) : new ArrayList<>();
    }
    
    public String getTraditionalMedicineIntegration() {
        return traditionalMedicineIntegration;
    }
    
    public void setTraditionalMedicineIntegration(String traditionalMedicineIntegration) {
        this.traditionalMedicineIntegration = traditionalMedicineIntegration != null ? traditionalMedicineIntegration : "";
    }
}