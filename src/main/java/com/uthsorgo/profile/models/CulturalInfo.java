package com.uthsorgo.profile.models;

import java.util.ArrayList;
import java.util.List;

/**
 * Model class representing cultural preferences and considerations
 * Bangladesh-specific cultural information for healthcare delivery
 */
public class CulturalInfo {
    
    private String preferredLanguage;
    private String religion;
    private List<String> dietaryRestrictions;
    private boolean prayerTimeConsideration;
    private boolean ramadanAdaptation;
    private String culturalNotes;
    
    // Constructor
    public CulturalInfo() {
        this.preferredLanguage = "Bengali";
        this.religion = "";
        this.dietaryRestrictions = new ArrayList<>();
        this.prayerTimeConsideration = false;
        this.ramadanAdaptation = false;
        this.culturalNotes = "";
    }
    
    public CulturalInfo(String preferredLanguage, String religion, 
                       List<String> dietaryRestrictions, boolean prayerTimeConsideration, 
                       boolean ramadanAdaptation, String culturalNotes) {
        this.preferredLanguage = preferredLanguage != null ? preferredLanguage : "Bengali";
        this.religion = religion != null ? religion : "";
        this.dietaryRestrictions = dietaryRestrictions != null ? new ArrayList<>(dietaryRestrictions) : new ArrayList<>();
        this.prayerTimeConsideration = prayerTimeConsideration;
        this.ramadanAdaptation = ramadanAdaptation;
        this.culturalNotes = culturalNotes != null ? culturalNotes : "";
    }
    
    // Getters and Setters
    public String getPreferredLanguage() {
        return preferredLanguage;
    }
    
    public void setPreferredLanguage(String preferredLanguage) {
        this.preferredLanguage = preferredLanguage != null ? preferredLanguage : "Bengali";
    }
    
    public String getReligion() {
        return religion;
    }
    
    public void setReligion(String religion) {
        this.religion = religion != null ? religion : "";
    }
    
    public List<String> getDietaryRestrictions() {
        return dietaryRestrictions;
    }
    
    public void setDietaryRestrictions(List<String> dietaryRestrictions) {
        this.dietaryRestrictions = dietaryRestrictions != null ? new ArrayList<>(dietaryRestrictions) : new ArrayList<>();
    }
    
    public boolean isPrayerTimeConsideration() {
        return prayerTimeConsideration;
    }
    
    public void setPrayerTimeConsideration(boolean prayerTimeConsideration) {
        this.prayerTimeConsideration = prayerTimeConsideration;
    }
    
    public boolean isRamadanAdaptation() {
        return ramadanAdaptation;
    }
    
    public void setRamadanAdaptation(boolean ramadanAdaptation) {
        this.ramadanAdaptation = ramadanAdaptation;
    }
    
    public String getCulturalNotes() {
        return culturalNotes;
    }
    
    public void setCulturalNotes(String culturalNotes) {
        this.culturalNotes = culturalNotes != null ? culturalNotes : "";
    }
}