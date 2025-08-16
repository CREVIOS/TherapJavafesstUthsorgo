package com.uthsorgo.medication.models;

import java.util.ArrayList;
import java.util.List;

/**
 * Model class representing alert configuration for medication management
 * Provider and family notification configuration for medication alerts
 */
public class AlertConfig {
    
    private List<String> providerContacts;
    private List<String> familyContacts;
    private String escalationLevel; // LOW, MEDIUM, HIGH, CRITICAL
    private boolean emergencyAlerts;
    private String alertMethods; // SMS, EMAIL, CALL, APP_NOTIFICATION
    private int alertFrequency; // Minutes between repeat alerts
    private boolean acknowledgeRequired;
    private String customAlertMessage;
    
    // Constructor
    public AlertConfig() {
        this.providerContacts = new ArrayList<>();
        this.familyContacts = new ArrayList<>();
        this.escalationLevel = "MEDIUM";
        this.emergencyAlerts = true;
        this.alertMethods = "SMS,APP_NOTIFICATION";
        this.alertFrequency = 30; // 30 minutes between repeats
        this.acknowledgeRequired = false;
        this.customAlertMessage = "";
    }
    
    public AlertConfig(List<String> providerContacts, List<String> familyContacts, String escalationLevel,
                      boolean emergencyAlerts, String alertMethods, int alertFrequency,
                      boolean acknowledgeRequired, String customAlertMessage) {
        this.providerContacts = providerContacts != null ? new ArrayList<>(providerContacts) : new ArrayList<>();
        this.familyContacts = familyContacts != null ? new ArrayList<>(familyContacts) : new ArrayList<>();
        this.escalationLevel = escalationLevel != null ? escalationLevel : "MEDIUM";
        this.emergencyAlerts = emergencyAlerts;
        this.alertMethods = alertMethods != null ? alertMethods : "SMS,APP_NOTIFICATION";
        this.alertFrequency = alertFrequency;
        this.acknowledgeRequired = acknowledgeRequired;
        this.customAlertMessage = customAlertMessage != null ? customAlertMessage : "";
    }
    
    // Getters and Setters
    public List<String> getProviderContacts() {
        return providerContacts;
    }
    
    public void setProviderContacts(List<String> providerContacts) {
        this.providerContacts = providerContacts != null ? new ArrayList<>(providerContacts) : new ArrayList<>();
    }
    
    public List<String> getFamilyContacts() {
        return familyContacts;
    }
    
    public void setFamilyContacts(List<String> familyContacts) {
        this.familyContacts = familyContacts != null ? new ArrayList<>(familyContacts) : new ArrayList<>();
    }
    
    public String getEscalationLevel() {
        return escalationLevel;
    }
    
    public void setEscalationLevel(String escalationLevel) {
        this.escalationLevel = escalationLevel != null ? escalationLevel : "MEDIUM";
    }
    
    public boolean isEmergencyAlerts() {
        return emergencyAlerts;
    }
    
    public void setEmergencyAlerts(boolean emergencyAlerts) {
        this.emergencyAlerts = emergencyAlerts;
    }
    
    public String getAlertMethods() {
        return alertMethods;
    }
    
    public void setAlertMethods(String alertMethods) {
        this.alertMethods = alertMethods != null ? alertMethods : "SMS,APP_NOTIFICATION";
    }
    
    public int getAlertFrequency() {
        return alertFrequency;
    }
    
    public void setAlertFrequency(int alertFrequency) {
        this.alertFrequency = alertFrequency;
    }
    
    public boolean isAcknowledgeRequired() {
        return acknowledgeRequired;
    }
    
    public void setAcknowledgeRequired(boolean acknowledgeRequired) {
        this.acknowledgeRequired = acknowledgeRequired;
    }
    
    public String getCustomAlertMessage() {
        return customAlertMessage;
    }
    
    public void setCustomAlertMessage(String customAlertMessage) {
        this.customAlertMessage = customAlertMessage != null ? customAlertMessage : "";
    }
}