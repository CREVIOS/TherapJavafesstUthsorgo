package com.uthsorgo.healthplan.models;

import java.util.ArrayList;
import java.util.List;

/**
 * Model class representing exercise plan recommendations
 * Climate and culture-adapted exercise routines for Bangladesh
 */
public class ExercisePlan {
    
    private List<String> activities;
    private String frequency;
    private String duration;
    private String intensity;
    private List<String> monsoonAlternatives;
    private boolean indoorOptions;
    private String culturalConsiderations;
    private String specialInstructions;
    
    // Constructor
    public ExercisePlan() {
        this.activities = new ArrayList<>();
        this.frequency = "";
        this.duration = "";
        this.intensity = "";
        this.monsoonAlternatives = new ArrayList<>();
        this.indoorOptions = false;
        this.culturalConsiderations = "";
        this.specialInstructions = "";
    }
    
    public ExercisePlan(List<String> activities, String frequency, String duration, 
                       String intensity, List<String> monsoonAlternatives, 
                       boolean indoorOptions, String culturalConsiderations, String specialInstructions) {
        this.activities = activities != null ? new ArrayList<>(activities) : new ArrayList<>();
        this.frequency = frequency != null ? frequency : "";
        this.duration = duration != null ? duration : "";
        this.intensity = intensity != null ? intensity : "";
        this.monsoonAlternatives = monsoonAlternatives != null ? new ArrayList<>(monsoonAlternatives) : new ArrayList<>();
        this.indoorOptions = indoorOptions;
        this.culturalConsiderations = culturalConsiderations != null ? culturalConsiderations : "";
        this.specialInstructions = specialInstructions != null ? specialInstructions : "";
    }
    
    // Getters and Setters
    public List<String> getActivities() {
        return activities;
    }
    
    public void setActivities(List<String> activities) {
        this.activities = activities != null ? new ArrayList<>(activities) : new ArrayList<>();
    }
    
    public String getFrequency() {
        return frequency;
    }
    
    public void setFrequency(String frequency) {
        this.frequency = frequency != null ? frequency : "";
    }
    
    public String getDuration() {
        return duration;
    }
    
    public void setDuration(String duration) {
        this.duration = duration != null ? duration : "";
    }
    
    public String getIntensity() {
        return intensity;
    }
    
    public void setIntensity(String intensity) {
        this.intensity = intensity != null ? intensity : "";
    }
    
    public List<String> getMonsoonAlternatives() {
        return monsoonAlternatives;
    }
    
    public void setMonsoonAlternatives(List<String> monsoonAlternatives) {
        this.monsoonAlternatives = monsoonAlternatives != null ? new ArrayList<>(monsoonAlternatives) : new ArrayList<>();
    }
    
    public boolean isIndoorOptions() {
        return indoorOptions;
    }
    
    public void setIndoorOptions(boolean indoorOptions) {
        this.indoorOptions = indoorOptions;
    }
    
    public String getCulturalConsiderations() {
        return culturalConsiderations;
    }
    
    public void setCulturalConsiderations(String culturalConsiderations) {
        this.culturalConsiderations = culturalConsiderations != null ? culturalConsiderations : "";
    }
    
    public String getSpecialInstructions() {
        return specialInstructions;
    }
    
    public void setSpecialInstructions(String specialInstructions) {
        this.specialInstructions = specialInstructions != null ? specialInstructions : "";
    }
}