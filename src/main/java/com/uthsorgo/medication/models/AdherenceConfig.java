package com.uthsorgo.medication.models;

import java.util.HashMap;
import java.util.Map;

/**
 * Model class representing medication adherence tracking configuration
 * Settings for medication adherence monitoring and reporting
 */
public class AdherenceConfig {
    
    private String trackingFrequency; // DAILY, WEEKLY, MONTHLY
    private boolean missedDoseAlerts;
    private int missedDoseThreshold;
    private boolean adherenceReports;
    private String reportingFrequency;
    private Map<String, String> adherenceTargets;
    private boolean patternAnalysis;
    private String improvementRecommendations;
    
    // Constructor
    public AdherenceConfig() {
        this.trackingFrequency = "DAILY";
        this.missedDoseAlerts = true;
        this.missedDoseThreshold = 1; // Alert after 1 missed dose
        this.adherenceReports = true;
        this.reportingFrequency = "WEEKLY";
        this.adherenceTargets = new HashMap<>();
        this.patternAnalysis = true;
        this.improvementRecommendations = "";
    }
    
    public AdherenceConfig(String trackingFrequency, boolean missedDoseAlerts, int missedDoseThreshold,
                          boolean adherenceReports, String reportingFrequency, Map<String, String> adherenceTargets,
                          boolean patternAnalysis, String improvementRecommendations) {
        this.trackingFrequency = trackingFrequency != null ? trackingFrequency : "DAILY";
        this.missedDoseAlerts = missedDoseAlerts;
        this.missedDoseThreshold = missedDoseThreshold;
        this.adherenceReports = adherenceReports;
        this.reportingFrequency = reportingFrequency != null ? reportingFrequency : "WEEKLY";
        this.adherenceTargets = adherenceTargets != null ? new HashMap<>(adherenceTargets) : new HashMap<>();
        this.patternAnalysis = patternAnalysis;
        this.improvementRecommendations = improvementRecommendations != null ? improvementRecommendations : "";
    }
    
    // Getters and Setters
    public String getTrackingFrequency() {
        return trackingFrequency;
    }
    
    public void setTrackingFrequency(String trackingFrequency) {
        this.trackingFrequency = trackingFrequency != null ? trackingFrequency : "DAILY";
    }
    
    public boolean isMissedDoseAlerts() {
        return missedDoseAlerts;
    }
    
    public void setMissedDoseAlerts(boolean missedDoseAlerts) {
        this.missedDoseAlerts = missedDoseAlerts;
    }
    
    public int getMissedDoseThreshold() {
        return missedDoseThreshold;
    }
    
    public void setMissedDoseThreshold(int missedDoseThreshold) {
        this.missedDoseThreshold = missedDoseThreshold;
    }
    
    public boolean isAdherenceReports() {
        return adherenceReports;
    }
    
    public void setAdherenceReports(boolean adherenceReports) {
        this.adherenceReports = adherenceReports;
    }
    
    public String getReportingFrequency() {
        return reportingFrequency;
    }
    
    public void setReportingFrequency(String reportingFrequency) {
        this.reportingFrequency = reportingFrequency != null ? reportingFrequency : "WEEKLY";
    }
    
    public Map<String, String> getAdherenceTargets() {
        return adherenceTargets;
    }
    
    public void setAdherenceTargets(Map<String, String> adherenceTargets) {
        this.adherenceTargets = adherenceTargets != null ? new HashMap<>(adherenceTargets) : new HashMap<>();
    }
    
    public boolean isPatternAnalysis() {
        return patternAnalysis;
    }
    
    public void setPatternAnalysis(boolean patternAnalysis) {
        this.patternAnalysis = patternAnalysis;
    }
    
    public String getImprovementRecommendations() {
        return improvementRecommendations;
    }
    
    public void setImprovementRecommendations(String improvementRecommendations) {
        this.improvementRecommendations = improvementRecommendations != null ? improvementRecommendations : "";
    }
}