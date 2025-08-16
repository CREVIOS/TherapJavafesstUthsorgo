package com.uthsorgo.observers;

import com.uthsorgo.events.EventPriority;
import com.uthsorgo.events.HealthcareEvent;
import com.uthsorgo.events.HealthcareEventObserver;
import com.uthsorgo.events.NotificationEvent;
import com.uthsorgo.services.NotificationService;

/**
 * Observer that handles notification events
 * Sends actual notifications when notification events are published
 */
public class NotificationObserver implements HealthcareEventObserver {
    
    private final NotificationService notificationService;
    
    public NotificationObserver(NotificationService notificationService) {
        this.notificationService = notificationService;
    }
    
    @Override
    public void onEvent(HealthcareEvent event) {
        if (event instanceof NotificationEvent) {
            NotificationEvent notificationEvent = (NotificationEvent) event;
            handleNotificationEvent(notificationEvent);
        }
    }
    
    @Override
    public String[] getInterestedEventTypes() {
        return new String[]{NotificationEvent.EVENT_TYPE};
    }
    
    @Override
    public String getObserverName() {
        return "NotificationObserver";
    }
    
    @Override
    public boolean canHandle(EventPriority priority) {
        // Handle all notification priorities
        return true;
    }
    
    private void handleNotificationEvent(NotificationEvent event) {
        try {
            String notificationId = notificationService.sendNotification(
                event.getRecipientId(),
                event.getMessage(),
                event.getNotificationType()
            );
            
            System.out.println("NotificationObserver: Sent notification " + notificationId + 
                             " for event " + event.getEventId());
                             
        } catch (Exception e) {
            System.err.println("NotificationObserver: Failed to send notification for event " + 
                             event.getEventId() + ": " + e.getMessage());
        }
    }
}
