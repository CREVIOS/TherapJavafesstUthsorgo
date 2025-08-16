package com.uthsorgo.ai;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.Map;

/**
 * Model class representing the result of AI processing
 * Contains processed data, metadata, and performance metrics
 */
public class ProcessingResult {
    
    private final String resultId;
    private final String serviceId;
    private Object processedData;
    private final Map<String, Object> metadata;
    private final LocalDateTime processedAt;
    private Long processingTimeMs;
    private Boolean isSuccessful;
    private String errorMessage;
    
    // Constructor
    public ProcessingResult(String resultId, String serviceId, Object processedData) {
        this.resultId = resultId;
        this.serviceId = serviceId;
        this.processedData = processedData;
        this.metadata = new HashMap<>();
        this.processedAt = LocalDateTime.now();
        this.isSuccessful = true;
        this.errorMessage = null;
    }
    
    // Constructor for error results
    public ProcessingResult(String resultId, String serviceId, String errorMessage) {
        this.resultId = resultId;
        this.serviceId = serviceId;
        this.processedData = null;
        this.metadata = new HashMap<>();
        this.processedAt = LocalDateTime.now();
        this.isSuccessful = false;
        this.errorMessage = errorMessage;
    }
    
    // Getters and Setters
    public String getResultId() {
        return resultId;
    }
    
    public String getServiceId() {
        return serviceId;
    }
    
    public Object getProcessedData() {
        return processedData;
    }
    
    public void setProcessedData(Object processedData) {
        this.processedData = processedData;
    }
    
    public Map<String, Object> getMetadata() {
        return metadata;
    }
    
    public void addMetadata(String key, Object value) {
        this.metadata.put(key, value);
    }
    
    public LocalDateTime getProcessedAt() {
        return processedAt;
    }
    
    public Long getProcessingTimeMs() {
        return processingTimeMs;
    }
    
    public void setProcessingTimeMs(Long processingTimeMs) {
        this.processingTimeMs = processingTimeMs;
    }
    
    public Boolean getIsSuccessful() {
        return isSuccessful;
    }
    
    public void setIsSuccessful(Boolean isSuccessful) {
        this.isSuccessful = isSuccessful;
    }
    
    public String getErrorMessage() {
        return errorMessage;
    }
    
    public void setErrorMessage(String errorMessage) {
        this.errorMessage = errorMessage;
        this.isSuccessful = false;
    }
}