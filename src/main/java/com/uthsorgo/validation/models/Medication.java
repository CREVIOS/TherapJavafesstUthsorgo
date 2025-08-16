package com.uthsorgo.validation.models;

/**
 * Model class representing a medication
 * Used in medication safety validation system
 */
public class Medication {
    
    private String medicationId;
    private String name;
    private String dosage;
    private String frequency;
    private String route; // oral, injection, topical, etc.
    private String activeIngredient;
    private String manufacturer;
    
    // Constructor
    public Medication() {
        this.medicationId = "";
        this.name = "";
        this.dosage = "";
        this.frequency = "";
        this.route = "";
        this.activeIngredient = "";
        this.manufacturer = "";
    }
    
    public Medication(String medicationId, String name, String dosage, String frequency, 
                     String route, String activeIngredient, String manufacturer) {
        this.medicationId = medicationId != null ? medicationId : "";
        this.name = name != null ? name : "";
        this.dosage = dosage != null ? dosage : "";
        this.frequency = frequency != null ? frequency : "";
        this.route = route != null ? route : "";
        this.activeIngredient = activeIngredient != null ? activeIngredient : "";
        this.manufacturer = manufacturer != null ? manufacturer : "";
    }
    
    // Getters and Setters
    public String getMedicationId() {
        return medicationId;
    }
    
    public void setMedicationId(String medicationId) {
        this.medicationId = medicationId != null ? medicationId : "";
    }
    
    public String getName() {
        return name;
    }
    
    public void setName(String name) {
        this.name = name != null ? name : "";
    }
    
    public String getDosage() {
        return dosage;
    }
    
    public void setDosage(String dosage) {
        this.dosage = dosage != null ? dosage : "";
    }
    
    public String getFrequency() {
        return frequency;
    }
    
    public void setFrequency(String frequency) {
        this.frequency = frequency != null ? frequency : "";
    }
    
    public String getRoute() {
        return route;
    }
    
    public void setRoute(String route) {
        this.route = route != null ? route : "";
    }
    
    public String getActiveIngredient() {
        return activeIngredient;
    }
    
    public void setActiveIngredient(String activeIngredient) {
        this.activeIngredient = activeIngredient != null ? activeIngredient : "";
    }
    
    public String getManufacturer() {
        return manufacturer;
    }
    
    public void setManufacturer(String manufacturer) {
        this.manufacturer = manufacturer != null ? manufacturer : "";
    }
}