package com.uthsorgo.validation;

import com.uthsorgo.validation.models.Medication;
import com.uthsorgo.validation.models.ValidationResult;
import java.util.ArrayList;
import java.util.List;

/**
 * Request Object for Medication Safety Validation Chain of Responsibility Pattern
 * Represents a medication validation request with accumulated validation results
 */
public class MedicationValidationRequest {
    
    private String requestId;
    private String patientId;
    private Medication medication;
    private List<Medication> currentMedications;
    private List<ValidationResult> validationResults;
    private boolean isSafe;
    private boolean validationComplete;
    
    // Constructor
    public MedicationValidationRequest(String requestId, String patientId, Medication medication, 
                                     List<Medication> currentMedications) {
        this.requestId = requestId != null ? requestId : "";
        this.patientId = patientId != null ? patientId : "";
        this.medication = medication;
        this.currentMedications = currentMedications != null ? new ArrayList<>(currentMedications) : new ArrayList<>();
        this.validationResults = new ArrayList<>();
        this.isSafe = true; // Assume safe until proven otherwise
        this.validationComplete = false;
    }
    
    // Getters and Setters
    public String getRequestId() {
        return requestId;
    }
    
    public void setRequestId(String requestId) {
        this.requestId = requestId != null ? requestId : "";
    }
    
    public String getPatientId() {
        return patientId;
    }
    
    public void setPatientId(String patientId) {
        this.patientId = patientId != null ? patientId : "";
    }
    
    public Medication getMedication() {
        return medication;
    }
    
    public void setMedication(Medication medication) {
        this.medication = medication;
    }
    
    public List<Medication> getCurrentMedications() {
        return currentMedications;
    }
    
    public void setCurrentMedications(List<Medication> currentMedications) {
        this.currentMedications = currentMedications != null ? new ArrayList<>(currentMedications) : new ArrayList<>();
    }
    
    public List<ValidationResult> getValidationResults() {
        return validationResults;
    }
    
    public void setValidationResults(List<ValidationResult> validationResults) {
        this.validationResults = validationResults != null ? new ArrayList<>(validationResults) : new ArrayList<>();
    }
    
    public boolean isSafe() {
        return isSafe;
    }
    
    public void setSafe(boolean safe) {
        isSafe = safe;
    }
    

    
    public void setValidationComplete(boolean validationComplete) {
        this.validationComplete = validationComplete;
    }
    
    // Core Methods defined in the design
    
    /**
     * Adds validation result from each handler
     * Updates overall safety status based on severity
     * @param result ValidationResult from a validation handler
     */
    public void addValidationResult(ValidationResult result) {
        if (result != null) {
            validationResults.add(result);
            
            // Update overall safety based on result
            if (!result.isValid()) {
                this.isSafe = false;
                
                // Mark validation complete if critical safety issue found
                if ("CRITICAL".equals(result.getSeverity())) {
                    this.validationComplete = true;
                }
            }
        }
    }
    
    /**
     * Determines if validation chain should continue
     * Returns true if critical safety issue found
     * @return Boolean indicating if validation should stop
     */
    public Boolean isValidationComplete() {
        // TODO: Implement validation completion logic
        // - Stop if critical safety issue found
        // - Continue for lower severity issues
        // - Complete when all handlers have processed
        
        // Stop validation if critical issue found
        for (ValidationResult result : validationResults) {
            if ("CRITICAL".equals(result.getSeverity())) {
                return true;
            }
        }
        
        // Otherwise continue with validation chain
        return validationComplete;
    }
    
    /**
     * Gets the highest severity level from all validation results
     * @return String representing highest severity (CRITICAL, HIGH, MEDIUM, LOW)
     */
    public String getHighestSeverity() {
        String highestSeverity = "LOW";
        
        for (ValidationResult result : validationResults) {
            String severity = result.getSeverity();
            
            if ("CRITICAL".equals(severity)) {
                return "CRITICAL";
            } else if ("HIGH".equals(severity) && !"CRITICAL".equals(highestSeverity)) {
                highestSeverity = "HIGH";
            } else if ("MEDIUM".equals(severity) && "LOW".equals(highestSeverity)) {
                highestSeverity = "MEDIUM";
            }
        }
        
        return highestSeverity;
    }
    
    /**
     * Gets all validation messages as a formatted string
     * @return String containing all validation messages
     */
    public String getAllValidationMessages() {
        StringBuilder messages = new StringBuilder();
        
        for (ValidationResult result : validationResults) {
            messages.append(result.getHandlerName())
                   .append(": ")
                   .append(result.getMessage())
                   .append(" (")
                   .append(result.getSeverity())
                   .append(")\n");
        }
        
        return messages.toString();
    }
}