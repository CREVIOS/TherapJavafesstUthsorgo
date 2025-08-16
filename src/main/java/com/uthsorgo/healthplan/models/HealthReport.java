package com.uthsorgo.healthplan.models;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * Model class representing health progress report
 * Creates progress report for healthcare providers with adherence metrics and outcomes
 */
public class HealthReport {
    
    private String reportId;
    private String planId;
    private String patientId;
    private LocalDateTime generatedAt;
    private Map<String, String> adherenceMetrics;
    private List<String> healthOutcomes;
    private List<String> recommendations;
    private String overallProgress;
    private Map<String, Object> performanceData;
    
    // Constructor
    public HealthReport() {
        this.reportId = "";
        this.planId = "";
        this.patientId = "";
        this.generatedAt = LocalDateTime.now();
        this.adherenceMetrics = new HashMap<>();
        this.healthOutcomes = new ArrayList<>();
        this.recommendations = new ArrayList<>();
        this.overallProgress = "";
        this.performanceData = new HashMap<>();
    }
    
    public HealthReport(String reportId, String planId, String patientId, LocalDateTime generatedAt,
                       Map<String, String> adherenceMetrics, List<String> healthOutcomes,
                       List<String> recommendations, String overallProgress, Map<String, Object> performanceData) {
        this.reportId = reportId != null ? reportId : "";
        this.planId = planId != null ? planId : "";
        this.patientId = patientId != null ? patientId : "";
        this.generatedAt = generatedAt != null ? generatedAt : LocalDateTime.now();
        this.adherenceMetrics = adherenceMetrics != null ? new HashMap<>(adherenceMetrics) : new HashMap<>();
        this.healthOutcomes = healthOutcomes != null ? new ArrayList<>(healthOutcomes) : new ArrayList<>();
        this.recommendations = recommendations != null ? new ArrayList<>(recommendations) : new ArrayList<>();
        this.overallProgress = overallProgress != null ? overallProgress : "";
        this.performanceData = performanceData != null ? new HashMap<>(performanceData) : new HashMap<>();
    }
    
    // Getters and Setters
    public String getReportId() {
        return reportId;
    }
    
    public void setReportId(String reportId) {
        this.reportId = reportId != null ? reportId : "";
    }
    
    public String getPlanId() {
        return planId;
    }
    
    public void setPlanId(String planId) {
        this.planId = planId != null ? planId : "";
    }
    
    public String getPatientId() {
        return patientId;
    }
    
    public void setPatientId(String patientId) {
        this.patientId = patientId != null ? patientId : "";
    }
    
    public LocalDateTime getGeneratedAt() {
        return generatedAt;
    }
    
    public void setGeneratedAt(LocalDateTime generatedAt) {
        this.generatedAt = generatedAt != null ? generatedAt : LocalDateTime.now();
    }
    
    public Map<String, String> getAdherenceMetrics() {
        return adherenceMetrics;
    }
    
    public void setAdherenceMetrics(Map<String, String> adherenceMetrics) {
        this.adherenceMetrics = adherenceMetrics != null ? new HashMap<>(adherenceMetrics) : new HashMap<>();
    }
    
    public List<String> getHealthOutcomes() {
        return healthOutcomes;
    }
    
    public void setHealthOutcomes(List<String> healthOutcomes) {
        this.healthOutcomes = healthOutcomes != null ? new ArrayList<>(healthOutcomes) : new ArrayList<>();
    }
    
    public List<String> getRecommendations() {
        return recommendations;
    }
    
    public void setRecommendations(List<String> recommendations) {
        this.recommendations = recommendations != null ? new ArrayList<>(recommendations) : new ArrayList<>();
    }
    
    public String getOverallProgress() {
        return overallProgress;
    }
    
    public void setOverallProgress(String overallProgress) {
        this.overallProgress = overallProgress != null ? overallProgress : "";
    }
    
    public Map<String, Object> getPerformanceData() {
        return performanceData;
    }
    
    public void setPerformanceData(Map<String, Object> performanceData) {
        this.performanceData = performanceData != null ? new HashMap<>(performanceData) : new HashMap<>();
    }
}