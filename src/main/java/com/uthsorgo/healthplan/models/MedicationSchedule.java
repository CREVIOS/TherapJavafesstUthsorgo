package com.uthsorgo.healthplan.models;

import java.time.LocalTime;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * Model class representing medication schedule
 * Integrated medication management with health plan
 */
public class MedicationSchedule {
    
    private Map<String, List<LocalTime>> medicationTimes;
    private List<String> medications;
    private Map<String, String> dosageInstructions;
    private boolean prayerTimeAlignment;
    private boolean mealTimeAlignment;
    private String specialInstructions;
    private boolean ramadanAdapted;
    
    // Constructor
    public MedicationSchedule() {
        this.medicationTimes = new HashMap<>();
        this.medications = new ArrayList<>();
        this.dosageInstructions = new HashMap<>();
        this.prayerTimeAlignment = false;
        this.mealTimeAlignment = false;
        this.specialInstructions = "";
        this.ramadanAdapted = false;
    }
    
    public MedicationSchedule(Map<String, List<LocalTime>> medicationTimes, List<String> medications,
                             Map<String, String> dosageInstructions, boolean prayerTimeAlignment,
                             boolean mealTimeAlignment, String specialInstructions, boolean ramadanAdapted) {
        this.medicationTimes = medicationTimes != null ? new HashMap<>(medicationTimes) : new HashMap<>();
        this.medications = medications != null ? new ArrayList<>(medications) : new ArrayList<>();
        this.dosageInstructions = dosageInstructions != null ? new HashMap<>(dosageInstructions) : new HashMap<>();
        this.prayerTimeAlignment = prayerTimeAlignment;
        this.mealTimeAlignment = mealTimeAlignment;
        this.specialInstructions = specialInstructions != null ? specialInstructions : "";
        this.ramadanAdapted = ramadanAdapted;
    }
    
    // Getters and Setters
    public Map<String, List<LocalTime>> getMedicationTimes() {
        return medicationTimes;
    }
    
    public void setMedicationTimes(Map<String, List<LocalTime>> medicationTimes) {
        this.medicationTimes = medicationTimes != null ? new HashMap<>(medicationTimes) : new HashMap<>();
    }
    
    public List<String> getMedications() {
        return medications;
    }
    
    public void setMedications(List<String> medications) {
        this.medications = medications != null ? new ArrayList<>(medications) : new ArrayList<>();
    }
    
    public Map<String, String> getDosageInstructions() {
        return dosageInstructions;
    }
    
    public void setDosageInstructions(Map<String, String> dosageInstructions) {
        this.dosageInstructions = dosageInstructions != null ? new HashMap<>(dosageInstructions) : new HashMap<>();
    }
    
    public boolean isPrayerTimeAlignment() {
        return prayerTimeAlignment;
    }
    
    public void setPrayerTimeAlignment(boolean prayerTimeAlignment) {
        this.prayerTimeAlignment = prayerTimeAlignment;
    }
    
    public boolean isMealTimeAlignment() {
        return mealTimeAlignment;
    }
    
    public void setMealTimeAlignment(boolean mealTimeAlignment) {
        this.mealTimeAlignment = mealTimeAlignment;
    }
    
    public String getSpecialInstructions() {
        return specialInstructions;
    }
    
    public void setSpecialInstructions(String specialInstructions) {
        this.specialInstructions = specialInstructions != null ? specialInstructions : "";
    }
    
    public boolean isRamadanAdapted() {
        return ramadanAdapted;
    }
    
    public void setRamadanAdapted(boolean ramadanAdapted) {
        this.ramadanAdapted = ramadanAdapted;
    }
}