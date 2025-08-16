package com.uthsorgo.healthplan.models;

import java.util.ArrayList;
import java.util.List;

/**
 * Model class representing dietary plan recommendations
 * Culturally appropriate dietary recommendations for Bangladesh
 */
public class DietaryPlan {
    
    private List<String> recommendedFoods;
    private List<String> restrictedFoods;
    private List<String> mealTiming;
    private String culturalAdaptations;
    private boolean halalCompliant;
    private boolean ramadanAdapted;
    private String specialNotes;
    
    // Constructor
    public DietaryPlan() {
        this.recommendedFoods = new ArrayList<>();
        this.restrictedFoods = new ArrayList<>();
        this.mealTiming = new ArrayList<>();
        this.culturalAdaptations = "";
        this.halalCompliant = false;
        this.ramadanAdapted = false;
        this.specialNotes = "";
    }
    
    public DietaryPlan(List<String> recommendedFoods, List<String> restrictedFoods, 
                      List<String> mealTiming, String culturalAdaptations, 
                      boolean halalCompliant, boolean ramadanAdapted, String specialNotes) {
        this.recommendedFoods = recommendedFoods != null ? new ArrayList<>(recommendedFoods) : new ArrayList<>();
        this.restrictedFoods = restrictedFoods != null ? new ArrayList<>(restrictedFoods) : new ArrayList<>();
        this.mealTiming = mealTiming != null ? new ArrayList<>(mealTiming) : new ArrayList<>();
        this.culturalAdaptations = culturalAdaptations != null ? culturalAdaptations : "";
        this.halalCompliant = halalCompliant;
        this.ramadanAdapted = ramadanAdapted;
        this.specialNotes = specialNotes != null ? specialNotes : "";
    }
    
    // Getters and Setters
    public List<String> getRecommendedFoods() {
        return recommendedFoods;
    }
    
    public void setRecommendedFoods(List<String> recommendedFoods) {
        this.recommendedFoods = recommendedFoods != null ? new ArrayList<>(recommendedFoods) : new ArrayList<>();
    }
    
    public List<String> getRestrictedFoods() {
        return restrictedFoods;
    }
    
    public void setRestrictedFoods(List<String> restrictedFoods) {
        this.restrictedFoods = restrictedFoods != null ? new ArrayList<>(restrictedFoods) : new ArrayList<>();
    }
    
    public List<String> getMealTiming() {
        return mealTiming;
    }
    
    public void setMealTiming(List<String> mealTiming) {
        this.mealTiming = mealTiming != null ? new ArrayList<>(mealTiming) : new ArrayList<>();
    }
    
    public String getCulturalAdaptations() {
        return culturalAdaptations;
    }
    
    public void setCulturalAdaptations(String culturalAdaptations) {
        this.culturalAdaptations = culturalAdaptations != null ? culturalAdaptations : "";
    }
    
    public boolean isHalalCompliant() {
        return halalCompliant;
    }
    
    public void setHalalCompliant(boolean halalCompliant) {
        this.halalCompliant = halalCompliant;
    }
    
    public boolean isRamadanAdapted() {
        return ramadanAdapted;
    }
    
    public void setRamadanAdapted(boolean ramadanAdapted) {
        this.ramadanAdapted = ramadanAdapted;
    }
    
    public String getSpecialNotes() {
        return specialNotes;
    }
    
    public void setSpecialNotes(String specialNotes) {
        this.specialNotes = specialNotes != null ? specialNotes : "";
    }
}