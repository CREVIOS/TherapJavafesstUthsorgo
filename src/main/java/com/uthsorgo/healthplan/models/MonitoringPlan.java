package com.uthsorgo.healthplan.models;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * Model class representing health monitoring plan
 * Health monitoring schedule and metrics tracking
 */
public class MonitoringPlan {
    
    private String frequency;
    private List<String> metrics;
    private Map<String, String> targetRanges;
    private List<String> alertConditions;
    private String reportingSchedule;
    private boolean realTimeMonitoring;
    private String deviceIntegration;
    private String providerNotifications;
    
    // Constructor
    public MonitoringPlan() {
        this.frequency = "";
        this.metrics = new ArrayList<>();
        this.targetRanges = new HashMap<>();
        this.alertConditions = new ArrayList<>();
        this.reportingSchedule = "";
        this.realTimeMonitoring = false;
        this.deviceIntegration = "";
        this.providerNotifications = "";
    }
    
    public MonitoringPlan(String frequency, List<String> metrics, Map<String, String> targetRanges,
                         List<String> alertConditions, String reportingSchedule, boolean realTimeMonitoring,
                         String deviceIntegration, String providerNotifications) {
        this.frequency = frequency != null ? frequency : "";
        this.metrics = metrics != null ? new ArrayList<>(metrics) : new ArrayList<>();
        this.targetRanges = targetRanges != null ? new HashMap<>(targetRanges) : new HashMap<>();
        this.alertConditions = alertConditions != null ? new ArrayList<>(alertConditions) : new ArrayList<>();
        this.reportingSchedule = reportingSchedule != null ? reportingSchedule : "";
        this.realTimeMonitoring = realTimeMonitoring;
        this.deviceIntegration = deviceIntegration != null ? deviceIntegration : "";
        this.providerNotifications = providerNotifications != null ? providerNotifications : "";
    }
    
    // Getters and Setters
    public String getFrequency() {
        return frequency;
    }
    
    public void setFrequency(String frequency) {
        this.frequency = frequency != null ? frequency : "";
    }
    
    public List<String> getMetrics() {
        return metrics;
    }
    
    public void setMetrics(List<String> metrics) {
        this.metrics = metrics != null ? new ArrayList<>(metrics) : new ArrayList<>();
    }
    
    public Map<String, String> getTargetRanges() {
        return targetRanges;
    }
    
    public void setTargetRanges(Map<String, String> targetRanges) {
        this.targetRanges = targetRanges != null ? new HashMap<>(targetRanges) : new HashMap<>();
    }
    
    public List<String> getAlertConditions() {
        return alertConditions;
    }
    
    public void setAlertConditions(List<String> alertConditions) {
        this.alertConditions = alertConditions != null ? new ArrayList<>(alertConditions) : new ArrayList<>();
    }
    
    public String getReportingSchedule() {
        return reportingSchedule;
    }
    
    public void setReportingSchedule(String reportingSchedule) {
        this.reportingSchedule = reportingSchedule != null ? reportingSchedule : "";
    }
    
    public boolean isRealTimeMonitoring() {
        return realTimeMonitoring;
    }
    
    public void setRealTimeMonitoring(boolean realTimeMonitoring) {
        this.realTimeMonitoring = realTimeMonitoring;
    }
    
    public String getDeviceIntegration() {
        return deviceIntegration;
    }
    
    public void setDeviceIntegration(String deviceIntegration) {
        this.deviceIntegration = deviceIntegration != null ? deviceIntegration : "";
    }
    
    public String getProviderNotifications() {
        return providerNotifications;
    }
    
    public void setProviderNotifications(String providerNotifications) {
        this.providerNotifications = providerNotifications != null ? providerNotifications : "";
    }
}