package com.uthsorgo.matching;

import com.uthsorgo.matching.enums.UrgencyLevel;
import com.uthsorgo.matching.models.Provider;
import java.util.ArrayList;
import java.util.List;

/**
 * Request Object for Patient-Provider Matching Chain of Responsibility Pattern
 * Represents a patient request for provider matching with accumulated results
 */
public class MatchingRequest {
    
    private String requestId;
    private String patientId;
    private UrgencyLevel urgencyLevel;
    private String specialtyNeeded;
    private String location;
    private List<Provider> matchedProviders;

    
    // Constructor
    public MatchingRequest(String requestId, String patientId, UrgencyLevel urgencyLevel, 
                          String specialtyNeeded, String location) {
        this.requestId = requestId != null ? requestId : "";
        this.patientId = patientId != null ? patientId : "";
        this.urgencyLevel = urgencyLevel != null ? urgencyLevel : UrgencyLevel.ROUTINE;
        this.specialtyNeeded = specialtyNeeded != null ? specialtyNeeded : "";
        this.location = location != null ? location : "";
        this.matchedProviders = new ArrayList<>();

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
    
    public UrgencyLevel getUrgencyLevel() {
        return urgencyLevel;
    }
    
    public void setUrgencyLevel(UrgencyLevel urgencyLevel) {
        this.urgencyLevel = urgencyLevel != null ? urgencyLevel : UrgencyLevel.ROUTINE;
    }
    
    public String getSpecialtyNeeded() {
        return specialtyNeeded;
    }
    
    public void setSpecialtyNeeded(String specialtyNeeded) {
        this.specialtyNeeded = specialtyNeeded != null ? specialtyNeeded : "";
    }
    
    public String getLocation() {
        return location;
    }
    
    public void setLocation(String location) {
        this.location = location != null ? location : "";
    }
    
    public List<Provider> getMatchedProviders() {
        return matchedProviders;
    }
    
    public void setMatchedProviders(List<Provider> matchedProviders) {
        this.matchedProviders = matchedProviders != null ? new ArrayList<>(matchedProviders) : new ArrayList<>();
    }
    

    

    
    // Core Methods defined in the design
    
    /**
     * Adds provider to matched results during chain processing
     * Each handler adds qualifying providers to the list
     * @param provider Provider to add to matched results
     */
    public void addMatchedProvider(Provider provider) {
        if (provider != null && !matchedProviders.contains(provider)) {
            matchedProviders.add(provider);
        }
    }
    
    /**
     * Checks if request has been sufficiently processed
     * Returns true when enough providers found or emergency handled
     * @return Boolean indicating if request processing is complete
     */
    public Boolean isHandled() {
        // TODO: Implement logic to determine if request is sufficiently handled
        // - Check if minimum number of providers found
        // - For CRITICAL urgency, ensure emergency provider found
        // - For URGENT, ensure at least one qualified provider found
        // - For ROUTINE, ensure reasonable options available
        
        return switch (urgencyLevel) {
            case CRITICAL -> 
                // Critical cases need immediate emergency provider
                !matchedProviders.isEmpty();
            case URGENT -> 
                // Urgent cases need at least one qualified provider
                matchedProviders.size() >= 1;
            default -> 
                // Routine cases should have multiple options
                matchedProviders.size() >= 3;
        };
    }
}