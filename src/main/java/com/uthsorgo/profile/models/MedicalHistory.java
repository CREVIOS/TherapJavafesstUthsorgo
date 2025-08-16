package com.uthsorgo.profile.models;

import java.util.ArrayList;
import java.util.List;

/**
 * Model class representing patient medical history
 * Contains medical conditions, allergies, and current medications
 */
public class MedicalHistory {
    
    private List<String> conditions;
    private List<String> allergies;
    private List<String> currentMedications;
    private List<String> surgicalHistory;
    private String familyHistory;
    
    // Constructor
    public MedicalHistory() {
        this.conditions = new ArrayList<>();
        this.allergies = new ArrayList<>();
        this.currentMedications = new ArrayList<>();
        this.surgicalHistory = new ArrayList<>();
        this.familyHistory = "";
    }
    
    public MedicalHistory(List<String> conditions, List<String> allergies, 
                         List<String> currentMedications, List<String> surgicalHistory, 
                         String familyHistory) {
        this.conditions = conditions != null ? new ArrayList<>(conditions) : new ArrayList<>();
        this.allergies = allergies != null ? new ArrayList<>(allergies) : new ArrayList<>();
        this.currentMedications = currentMedications != null ? new ArrayList<>(currentMedications) : new ArrayList<>();
        this.surgicalHistory = surgicalHistory != null ? new ArrayList<>(surgicalHistory) : new ArrayList<>();
        this.familyHistory = familyHistory != null ? familyHistory : "";
    }
    
    // Getters and Setters
    public List<String> getConditions() {
        return conditions;
    }
    
    public void setConditions(List<String> conditions) {
        this.conditions = conditions != null ? new ArrayList<>(conditions) : new ArrayList<>();
    }
    
    public List<String> getAllergies() {
        return allergies;
    }
    
    public void setAllergies(List<String> allergies) {
        this.allergies = allergies != null ? new ArrayList<>(allergies) : new ArrayList<>();
    }
    
    public List<String> getCurrentMedications() {
        return currentMedications;
    }
    
    public void setCurrentMedications(List<String> currentMedications) {
        this.currentMedications = currentMedications != null ? new ArrayList<>(currentMedications) : new ArrayList<>();
    }
    
    public List<String> getSurgicalHistory() {
        return surgicalHistory;
    }
    
    public void setSurgicalHistory(List<String> surgicalHistory) {
        this.surgicalHistory = surgicalHistory != null ? new ArrayList<>(surgicalHistory) : new ArrayList<>();
    }
    
    public String getFamilyHistory() {
        return familyHistory;
    }
    
    public void setFamilyHistory(String familyHistory) {
        this.familyHistory = familyHistory != null ? familyHistory : "";
    }
}