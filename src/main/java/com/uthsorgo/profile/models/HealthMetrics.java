package com.uthsorgo.profile.models;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.Map;

/**
 * Model class representing patient health metrics and measurements
 * Contains physical measurements and baseline health data
 */
public class HealthMetrics {
    
    private Double height; // in cm
    private Double weight; // in kg
    private String bloodPressure;
    private Integer heartRate;
    private Double temperature; // in Celsius
    private String bloodType;
    private Double bmi;
    private Map<String, String> vitalSigns;
    private LocalDateTime lastUpdated;
    
    // Constructor
    public HealthMetrics() {
        this.height = 0.0;
        this.weight = 0.0;
        this.bloodPressure = "";
        this.heartRate = 0;
        this.temperature = 0.0;
        this.bloodType = "";
        this.bmi = 0.0;
        this.vitalSigns = new HashMap<>();
        this.lastUpdated = LocalDateTime.now();
    }
    
    public HealthMetrics(Double height, Double weight, String bloodPressure, 
                        Integer heartRate, Double temperature, String bloodType) {
        this.height = height != null ? height : 0.0;
        this.weight = weight != null ? weight : 0.0;
        this.bloodPressure = bloodPressure != null ? bloodPressure : "";
        this.heartRate = heartRate != null ? heartRate : 0;
        this.temperature = temperature != null ? temperature : 0.0;
        this.bloodType = bloodType != null ? bloodType : "";
        this.bmi = calculateBMI();
        this.vitalSigns = new HashMap<>();
        this.lastUpdated = LocalDateTime.now();
    }
    
    // Getters and Setters
    public Double getHeight() {
        return height;
    }
    
    public void setHeight(Double height) {
        this.height = height != null ? height : 0.0;
        this.bmi = calculateBMI();
    }
    
    public Double getWeight() {
        return weight;
    }
    
    public void setWeight(Double weight) {
        this.weight = weight != null ? weight : 0.0;
        this.bmi = calculateBMI();
    }
    
    public String getBloodPressure() {
        return bloodPressure;
    }
    
    public void setBloodPressure(String bloodPressure) {
        this.bloodPressure = bloodPressure != null ? bloodPressure : "";
    }
    
    public Integer getHeartRate() {
        return heartRate;
    }
    
    public void setHeartRate(Integer heartRate) {
        this.heartRate = heartRate != null ? heartRate : 0;
    }
    
    public Double getTemperature() {
        return temperature;
    }
    
    public void setTemperature(Double temperature) {
        this.temperature = temperature != null ? temperature : 0.0;
    }
    
    public String getBloodType() {
        return bloodType;
    }
    
    public void setBloodType(String bloodType) {
        this.bloodType = bloodType != null ? bloodType : "";
    }
    
    public Double getBmi() {
        return bmi;
    }
    
    public Map<String, String> getVitalSigns() {
        return vitalSigns;
    }
    
    public void setVitalSigns(Map<String, String> vitalSigns) {
        this.vitalSigns = vitalSigns != null ? new HashMap<>(vitalSigns) : new HashMap<>();
    }
    
    public LocalDateTime getLastUpdated() {
        return lastUpdated;
    }
    
    public void setLastUpdated(LocalDateTime lastUpdated) {
        this.lastUpdated = lastUpdated != null ? lastUpdated : LocalDateTime.now();
    }
    
    // Helper method to calculate BMI
    private Double calculateBMI() {
        if (height != null && weight != null && height > 0 && weight > 0) {
            double heightInMeters = height / 100.0;
            return weight / (heightInMeters * heightInMeters);
        }
        return 0.0;
    }
}