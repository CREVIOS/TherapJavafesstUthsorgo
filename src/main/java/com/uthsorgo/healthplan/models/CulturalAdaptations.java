package com.uthsorgo.healthplan.models;

import java.time.LocalTime;
import java.util.ArrayList;
import java.util.List;

/**
 * Model class representing Bangladesh-specific cultural adaptations
 * Prayer time accommodations, family meal structures, traditional practices
 */
public class CulturalAdaptations {
    
    private List<LocalTime> prayerTimes;
    private boolean ramadanAdjustments;
    private String familyMealStructure;
    private List<String> traditionalPractices;
    private String languagePreference;
    private boolean genderConsiderations;
    private String seasonalAdjustments;
    private String communitySupport;
    
    // Constructor
    public CulturalAdaptations() {
        this.prayerTimes = new ArrayList<>();
        this.ramadanAdjustments = false;
        this.familyMealStructure = "";
        this.traditionalPractices = new ArrayList<>();
        this.languagePreference = "Bengali";
        this.genderConsiderations = false;
        this.seasonalAdjustments = "";
        this.communitySupport = "";
    }
    
    public CulturalAdaptations(List<LocalTime> prayerTimes, boolean ramadanAdjustments,
                              String familyMealStructure, List<String> traditionalPractices,
                              String languagePreference, boolean genderConsiderations,
                              String seasonalAdjustments, String communitySupport) {
        this.prayerTimes = prayerTimes != null ? new ArrayList<>(prayerTimes) : new ArrayList<>();
        this.ramadanAdjustments = ramadanAdjustments;
        this.familyMealStructure = familyMealStructure != null ? familyMealStructure : "";
        this.traditionalPractices = traditionalPractices != null ? new ArrayList<>(traditionalPractices) : new ArrayList<>();
        this.languagePreference = languagePreference != null ? languagePreference : "Bengali";
        this.genderConsiderations = genderConsiderations;
        this.seasonalAdjustments = seasonalAdjustments != null ? seasonalAdjustments : "";
        this.communitySupport = communitySupport != null ? communitySupport : "";
    }
    
    // Getters and Setters
    public List<LocalTime> getPrayerTimes() {
        return prayerTimes;
    }
    
    public void setPrayerTimes(List<LocalTime> prayerTimes) {
        this.prayerTimes = prayerTimes != null ? new ArrayList<>(prayerTimes) : new ArrayList<>();
    }
    
    public boolean isRamadanAdjustments() {
        return ramadanAdjustments;
    }
    
    public void setRamadanAdjustments(boolean ramadanAdjustments) {
        this.ramadanAdjustments = ramadanAdjustments;
    }
    
    public String getFamilyMealStructure() {
        return familyMealStructure;
    }
    
    public void setFamilyMealStructure(String familyMealStructure) {
        this.familyMealStructure = familyMealStructure != null ? familyMealStructure : "";
    }
    
    public List<String> getTraditionalPractices() {
        return traditionalPractices;
    }
    
    public void setTraditionalPractices(List<String> traditionalPractices) {
        this.traditionalPractices = traditionalPractices != null ? new ArrayList<>(traditionalPractices) : new ArrayList<>();
    }
    
    public String getLanguagePreference() {
        return languagePreference;
    }
    
    public void setLanguagePreference(String languagePreference) {
        this.languagePreference = languagePreference != null ? languagePreference : "Bengali";
    }
    
    public boolean isGenderConsiderations() {
        return genderConsiderations;
    }
    
    public void setGenderConsiderations(boolean genderConsiderations) {
        this.genderConsiderations = genderConsiderations;
    }
    
    public String getSeasonalAdjustments() {
        return seasonalAdjustments;
    }
    
    public void setSeasonalAdjustments(String seasonalAdjustments) {
        this.seasonalAdjustments = seasonalAdjustments != null ? seasonalAdjustments : "";
    }
    
    public String getCommunitySupport() {
        return communitySupport;
    }
    
    public void setCommunitySupport(String communitySupport) {
        this.communitySupport = communitySupport != null ? communitySupport : "";
    }
}