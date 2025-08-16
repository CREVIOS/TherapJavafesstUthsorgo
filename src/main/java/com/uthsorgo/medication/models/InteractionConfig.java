package com.uthsorgo.medication.models;

import java.util.ArrayList;
import java.util.List;

/**
 * Model class representing drug interaction monitoring configuration
 * Configuration for drug interaction checking and monitoring
 */
public class InteractionConfig {
    
    private boolean enabled;
    private String checkingLevel; // BASIC, ADVANCED, CUSTOM
    private List<String> criticalInteractions;
    private List<String> foodInteractions;
    private boolean realTimeChecking;
    private boolean providerAlerts;
    private String escalationProtocol;
    
    // Constructor
    public InteractionConfig() {
        this.enabled = true;
        this.checkingLevel = "BASIC";
        this.criticalInteractions = new ArrayList<>();
        this.foodInteractions = new ArrayList<>();
        this.realTimeChecking = true;
        this.providerAlerts = true;
        this.escalationProtocol = "";
    }
    
    public InteractionConfig(boolean enabled, String checkingLevel, List<String> criticalInteractions,
                            List<String> foodInteractions, boolean realTimeChecking,
                            boolean providerAlerts, String escalationProtocol) {
        this.enabled = enabled;
        this.checkingLevel = checkingLevel != null ? checkingLevel : "BASIC";
        this.criticalInteractions = criticalInteractions != null ? new ArrayList<>(criticalInteractions) : new ArrayList<>();
        this.foodInteractions = foodInteractions != null ? new ArrayList<>(foodInteractions) : new ArrayList<>();
        this.realTimeChecking = realTimeChecking;
        this.providerAlerts = providerAlerts;
        this.escalationProtocol = escalationProtocol != null ? escalationProtocol : "";
    }
    
    // Getters and Setters
    public boolean isEnabled() {
        return enabled;
    }
    
    public void setEnabled(boolean enabled) {
        this.enabled = enabled;
    }
    
    public String getCheckingLevel() {
        return checkingLevel;
    }
    
    public void setCheckingLevel(String checkingLevel) {
        this.checkingLevel = checkingLevel != null ? checkingLevel : "BASIC";
    }
    
    public List<String> getCriticalInteractions() {
        return criticalInteractions;
    }
    
    public void setCriticalInteractions(List<String> criticalInteractions) {
        this.criticalInteractions = criticalInteractions != null ? new ArrayList<>(criticalInteractions) : new ArrayList<>();
    }
    
    public List<String> getFoodInteractions() {
        return foodInteractions;
    }
    
    public void setFoodInteractions(List<String> foodInteractions) {
        this.foodInteractions = foodInteractions != null ? new ArrayList<>(foodInteractions) : new ArrayList<>();
    }
    
    public boolean isRealTimeChecking() {
        return realTimeChecking;
    }
    
    public void setRealTimeChecking(boolean realTimeChecking) {
        this.realTimeChecking = realTimeChecking;
    }
    
    public boolean isProviderAlerts() {
        return providerAlerts;
    }
    
    public void setProviderAlerts(boolean providerAlerts) {
        this.providerAlerts = providerAlerts;
    }
    
    public String getEscalationProtocol() {
        return escalationProtocol;
    }
    
    public void setEscalationProtocol(String escalationProtocol) {
        this.escalationProtocol = escalationProtocol != null ? escalationProtocol : "";
    }
}