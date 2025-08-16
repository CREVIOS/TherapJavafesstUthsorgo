package com.uthsorgo.events;

/**
 * Event triggered when notifications need to be sent
 * Contains notification details and recipient information
 */
public class NotificationEvent extends HealthcareEvent {
    
    public static final String EVENT_TYPE = "NOTIFICATION_REQUESTED";
    
    private final String recipientId;
    private final String message;
    private final String notificationType;
    private final EventPriority priority;
    
    public NotificationEvent(String sourceId, String recipientId, String message, 
                           String notificationType, EventPriority priority) {
        super(EVENT_TYPE, sourceId);
        this.recipientId = recipientId;
        this.message = message;
        this.notificationType = notificationType;
        this.priority = priority != null ? priority : EventPriority.MEDIUM;
        
        // Add data to the event
        addData("recipientId", recipientId);
        addData("message", message);
        addData("notificationType", notificationType);
    }
    
    @Override
    public String getDescription() {
        return String.format("Notification requested for %s: %s (%s)", 
                           recipientId, 
                           message.length() > 50 ? message.substring(0, 47) + "..." : message,
                           notificationType);
    }
    
    @Override
    public EventPriority getPriority() {
        return priority;
    }
    
    // Getters
    public String getRecipientId() {
        return recipientId;
    }
    
    public String getMessage() {
        return message;
    }
    
    public String getNotificationType() {
        return notificationType;
    }
}
