package com.uthsorgo.confirmation;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.Map;

/**
 * Represents a confirmation request for healthcare operations
 * Replaces undo functionality with proper confirmation workflows
 */
public class ConfirmationRequest {
    
    private final String requestId;
    private final String operationType;
    private final String requesterId;
    private final LocalDateTime requestTime;
    private final LocalDateTime expiryTime;
    private final Map<String, Object> operationData;
    private ConfirmationStatus status;
    private String confirmationMessage;
    
    public ConfirmationRequest(String operationType, String requesterId, 
                             Map<String, Object> operationData, int expiryMinutes) {
        this.requestId = "CONFIRM-" + System.currentTimeMillis();
        this.operationType = operationType;
        this.requesterId = requesterId;
        this.requestTime = LocalDateTime.now();
        this.expiryTime = requestTime.plusMinutes(expiryMinutes);
        this.operationData = new HashMap<>(operationData);
        this.status = ConfirmationStatus.PENDING;
        this.confirmationMessage = "";
    }
    
    // Getters
    public String getRequestId() {
        return requestId;
    }
    
    public String getOperationType() {
        return operationType;
    }
    
    public String getRequesterId() {
        return requesterId;
    }
    
    public LocalDateTime getRequestTime() {
        return requestTime;
    }
    
    public LocalDateTime getExpiryTime() {
        return expiryTime;
    }
    
    public Map<String, Object> getOperationData() {
        return operationData;
    }
    
    public ConfirmationStatus getStatus() {
        return status;
    }
    
    public String getConfirmationMessage() {
        return confirmationMessage;
    }
    
    // Status management
    public void approve(String message) {
        this.status = ConfirmationStatus.APPROVED;
        this.confirmationMessage = message != null ? message : "Operation approved";
    }
    
    public void reject(String reason) {
        this.status = ConfirmationStatus.REJECTED;
        this.confirmationMessage = reason != null ? reason : "Operation rejected";
    }
    
    public void expire() {
        if (status == ConfirmationStatus.PENDING) {
            this.status = ConfirmationStatus.EXPIRED;
            this.confirmationMessage = "Confirmation request expired";
        }
    }
    
    // Utility methods
    public boolean isExpired() {
        return LocalDateTime.now().isAfter(expiryTime);
    }
    
    public boolean isPending() {
        return status == ConfirmationStatus.PENDING && !isExpired();
    }
    
    public boolean requiresUrgentAction() {
        return operationType.contains("EMERGENCY") || operationType.contains("CRITICAL");
    }
    
    public String getOperationSummary() {
        StringBuilder summary = new StringBuilder();
        summary.append("Operation: ").append(operationType).append("\n");
        summary.append("Requester: ").append(requesterId).append("\n");
        summary.append("Requested: ").append(requestTime).append("\n");
        summary.append("Expires: ").append(expiryTime).append("\n");
        
        if (!operationData.isEmpty()) {
            summary.append("Details:\n");
            operationData.forEach((key, value) -> 
                summary.append("  ").append(key).append(": ").append(value).append("\n"));
        }
        
        return summary.toString();
    }
    
    @Override
    public String toString() {
        return String.format("ConfirmationRequest{id='%s', type='%s', status=%s, requester='%s'}",
                requestId, operationType, status, requesterId);
    }
}
