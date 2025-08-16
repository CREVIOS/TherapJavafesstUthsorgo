package com.uthsorgo.validation.models;

/**
 * Model class representing validation result from medication safety checks
 * Contains validation outcome, severity, and recommendations
 */
public class ValidationResult {
    
    private String validationType;
    private boolean isValid;
    private String severity; // LOW, MEDIUM, HIGH, CRITICAL
    private String message;
    private String recommendation;
    private String handlerName;
    
    // Constructor
    public ValidationResult() {
        this.validationType = "";
        this.isValid = true;
        this.severity = "LOW";
        this.message = "";
        this.recommendation = "";
        this.handlerName = "";
    }
    
    public ValidationResult(String validationType, boolean isValid, String severity, 
                          String message, String recommendation, String handlerName) {
        this.validationType = validationType != null ? validationType : "";
        this.isValid = isValid;
        this.severity = severity != null ? severity : "LOW";
        this.message = message != null ? message : "";
        this.recommendation = recommendation != null ? recommendation : "";
        this.handlerName = handlerName != null ? handlerName : "";
    }
    
    // Getters and Setters
    public String getValidationType() {
        return validationType;
    }
    
    public void setValidationType(String validationType) {
        this.validationType = validationType != null ? validationType : "";
    }
    
    public boolean isValid() {
        return isValid;
    }
    
    public void setValid(boolean valid) {
        isValid = valid;
    }
    
    public String getSeverity() {
        return severity;
    }
    
    public void setSeverity(String severity) {
        this.severity = severity != null ? severity : "LOW";
    }
    
    public String getMessage() {
        return message;
    }
    
    public void setMessage(String message) {
        this.message = message != null ? message : "";
    }
    
    public String getRecommendation() {
        return recommendation;
    }
    
    public void setRecommendation(String recommendation) {
        this.recommendation = recommendation != null ? recommendation : "";
    }
    
    public String getHandlerName() {
        return handlerName;
    }
    
    public void setHandlerName(String handlerName) {
        this.handlerName = handlerName != null ? handlerName : "";
    }
}