package com.uthsorgo.profile.models;

import java.util.List;

/**
 * Model class representing provider-specific view of patient profile
 * Filters sensitive data based on provider permissions and medical relevance
 */
public class ProviderView {
    
    private String patientId;
    private BasicInfo basicInfo;
    private MedicalHistory medicalHistory;
    private HealthMetrics healthMetrics;
    private List<String> relevantCulturalInfo;
    private String emergencyContactSummary;
    private String profileCompleteness;
    
    // Constructor
    public ProviderView(String patientId, BasicInfo basicInfo, MedicalHistory medicalHistory, 
                       HealthMetrics healthMetrics, List<String> relevantCulturalInfo, 
                       String emergencyContactSummary, String profileCompleteness) {
        this.patientId = patientId;
        this.basicInfo = basicInfo;
        this.medicalHistory = medicalHistory;
        this.healthMetrics = healthMetrics;
        this.relevantCulturalInfo = relevantCulturalInfo;
        this.emergencyContactSummary = emergencyContactSummary;
        this.profileCompleteness = profileCompleteness;
    }
    
    // Getters and Setters
    public String getPatientId() {
        return patientId;
    }
    
    public void setPatientId(String patientId) {
        this.patientId = patientId;
    }
    
    public BasicInfo getBasicInfo() {
        return basicInfo;
    }
    
    public void setBasicInfo(BasicInfo basicInfo) {
        this.basicInfo = basicInfo;
    }
    
    public MedicalHistory getMedicalHistory() {
        return medicalHistory;
    }
    
    public void setMedicalHistory(MedicalHistory medicalHistory) {
        this.medicalHistory = medicalHistory;
    }
    
    public HealthMetrics getHealthMetrics() {
        return healthMetrics;
    }
    
    public void setHealthMetrics(HealthMetrics healthMetrics) {
        this.healthMetrics = healthMetrics;
    }
    
    public List<String> getRelevantCulturalInfo() {
        return relevantCulturalInfo;
    }
    
    public void setRelevantCulturalInfo(List<String> relevantCulturalInfo) {
        this.relevantCulturalInfo = relevantCulturalInfo;
    }
    
    public String getEmergencyContactSummary() {
        return emergencyContactSummary;
    }
    
    public void setEmergencyContactSummary(String emergencyContactSummary) {
        this.emergencyContactSummary = emergencyContactSummary;
    }
    
    public String getProfileCompleteness() {
        return profileCompleteness;
    }
    
    public void setProfileCompleteness(String profileCompleteness) {
        this.profileCompleteness = profileCompleteness;
    }
}