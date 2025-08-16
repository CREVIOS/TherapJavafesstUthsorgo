package com.uthsorgo.confirmation;

import com.uthsorgo.events.*;
import com.uthsorgo.services.NotificationService;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Service for managing confirmation workflows
 * Replaces undo functionality with proper approval processes
 */
public class ConfirmationService {
    
    private final Map<String, ConfirmationRequest> pendingConfirmations;
    private final NotificationService notificationService;
    private final HealthcareActionPublisher actionPublisher;
    
    public ConfirmationService(NotificationService notificationService, 
                             HealthcareActionPublisher actionPublisher) {
        this.pendingConfirmations = new ConcurrentHashMap<>();
        this.notificationService = notificationService;
        this.actionPublisher = actionPublisher;
    }
    
    /**
     * Requests confirmation for a healthcare operation
     * @param operationType Type of operation requiring confirmation
     * @param requesterId ID of the person requesting the operation
     * @param operationData Data related to the operation
     * @param approverIds IDs of people who can approve the operation
     * @param expiryMinutes Minutes until confirmation expires
     * @return Confirmation request ID
     */
    public String requestConfirmation(String operationType, String requesterId, 
                                    Map<String, Object> operationData, 
                                    String[] approverIds, int expiryMinutes) {
        // Create confirmation request
        ConfirmationRequest request = new ConfirmationRequest(operationType, requesterId, 
                                                            operationData, expiryMinutes);
        
        // Store the request
        pendingConfirmations.put(request.getRequestId(), request);
        
        // Send confirmation notifications to approvers
        sendConfirmationNotifications(request, approverIds);
        
        System.out.println("Confirmation requested: " + request.getRequestId() + 
                         " for operation: " + operationType);
        
        return request.getRequestId();
    }
    
    /**
     * Approves a confirmation request
     * @param requestId Confirmation request ID
     * @param approverId ID of the approver
     * @param message Optional approval message
     * @return true if approval was successful
     */
    public boolean approveConfirmation(String requestId, String approverId, String message) {
        ConfirmationRequest request = pendingConfirmations.get(requestId);
        
        if (request == null) {
            System.err.println("Confirmation request not found: " + requestId);
            return false;
        }
        
        if (!request.isPending()) {
            System.err.println("Confirmation request is not pending: " + requestId + 
                             " - Status: " + request.getStatus());
            return false;
        }
        
        if (request.isExpired()) {
            request.expire();
            System.err.println("Confirmation request has expired: " + requestId);
            return false;
        }
        
        // Approve the request
        request.approve(message);
        
        // Notify requester of approval
        notificationService.sendNotification(request.getRequesterId(),
            "Your " + request.getOperationType() + " request has been approved by " + approverId + 
            (message != null ? ". Message: " + message : ""),
            "APP_NOTIFICATION");
        
        // Publish approval event
        publishConfirmationEvent(request, "APPROVED", approverId);
        
        System.out.println("Confirmation approved: " + requestId + " by " + approverId);
        return true;
    }
    
    /**
     * Rejects a confirmation request
     * @param requestId Confirmation request ID
     * @param approverId ID of the person rejecting
     * @param reason Reason for rejection
     * @return true if rejection was successful
     */
    public boolean rejectConfirmation(String requestId, String approverId, String reason) {
        ConfirmationRequest request = pendingConfirmations.get(requestId);
        
        if (request == null) {
            System.err.println("Confirmation request not found: " + requestId);
            return false;
        }
        
        if (!request.isPending()) {
            System.err.println("Confirmation request is not pending: " + requestId);
            return false;
        }
        
        // Reject the request
        request.reject(reason);
        
        // Notify requester of rejection
        notificationService.sendNotification(request.getRequesterId(),
            "Your " + request.getOperationType() + " request has been rejected by " + approverId + 
            ". Reason: " + (reason != null ? reason : "No reason provided"),
            "APP_NOTIFICATION");
        
        // Publish rejection event
        publishConfirmationEvent(request, "REJECTED", approverId);
        
        System.out.println("Confirmation rejected: " + requestId + " by " + approverId + 
                         " - Reason: " + reason);
        return true;
    }
    
    /**
     * Gets confirmation request details
     * @param requestId Confirmation request ID
     * @return Confirmation request or null if not found
     */
    public ConfirmationRequest getConfirmationRequest(String requestId) {
        return pendingConfirmations.get(requestId);
    }
    
    /**
     * Gets all pending confirmation requests for a specific approver
     * @param approverId Approver ID
     * @return List of pending confirmation requests
     */
    public List<ConfirmationRequest> getPendingConfirmations(String approverId) {
        List<ConfirmationRequest> pending = new ArrayList<>();
        
        for (ConfirmationRequest request : pendingConfirmations.values()) {
            if (request.isPending()) {
                // In a real implementation, you would check if approverId is authorized
                pending.add(request);
            }
        }
        
        return pending;
    }
    
    /**
     * Expires old confirmation requests
     * Should be called periodically to clean up expired requests
     */
    public void expireOldRequests() {
        for (ConfirmationRequest request : pendingConfirmations.values()) {
            if (request.isPending() && request.isExpired()) {
                request.expire();
                
                // Notify requester that request expired
                notificationService.sendNotification(request.getRequesterId(),
                    "Your " + request.getOperationType() + " confirmation request has expired. " +
                    "Please submit a new request if still needed.",
                    "APP_NOTIFICATION");
                
                System.out.println("Confirmation request expired: " + request.getRequestId());
            }
        }
    }
    
    /**
     * Cancels a confirmation request (by the original requester)
     * @param requestId Confirmation request ID
     * @param requesterId ID of the original requester
     * @return true if cancellation was successful
     */
    public boolean cancelConfirmation(String requestId, String requesterId) {
        ConfirmationRequest request = pendingConfirmations.get(requestId);
        
        if (request == null) {
            return false;
        }
        
        if (!request.getRequesterId().equals(requesterId)) {
            System.err.println("Only the original requester can cancel a confirmation request");
            return false;
        }
        
        if (!request.isPending()) {
            return false;
        }
        
        request.reject("Cancelled by requester");
        
        System.out.println("Confirmation request cancelled: " + requestId);
        return true;
    }
    
    private void sendConfirmationNotifications(ConfirmationRequest request, String[] approverIds) {
        String notificationMessage = String.format(
            "Confirmation Required: %s\n" +
            "Requester: %s\n" +
            "Request ID: %s\n" +
            "Expires: %s\n" +
            "Details: %s",
            request.getOperationType(),
            request.getRequesterId(),
            request.getRequestId(),
            request.getExpiryTime(),
            request.getOperationSummary()
        );
        
        for (String approverId : approverIds) {
            notificationService.sendNotification(approverId, notificationMessage,
                                                   "APP_NOTIFICATION");
        }
    }
    
    private void publishConfirmationEvent(ConfirmationRequest request, String action, String actorId) {
        EventPriority priority = request.requiresUrgentAction() ? EventPriority.HIGH : EventPriority.MEDIUM;
        
        HealthcareAction confirmationAction = new HealthcareAction("CONFIRMATION_" + action, "CONFIRMATION_SERVICE", priority)
            .withData("requestId", request.getRequestId())
            .withData("operationType", request.getOperationType())
            .withData("actorId", actorId)
            .withData("originalRequester", request.getRequesterId())
            .withData("description", String.format("Confirmation %s: %s by %s", 
                                   action.toLowerCase(), request.getOperationType(), actorId));
        
        actionPublisher.publishAction(confirmationAction);
    }
}
