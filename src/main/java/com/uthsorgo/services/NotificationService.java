package com.uthsorgo.services;

/**
 * Service for handling notifications in the healthcare system
 */
public class NotificationService {
    
    /**
     * Sends a notification to a recipient
     * @param recipientId The recipient identifier
     * @param message The notification message
     * @param type The type of notification (SMS, EMAIL, APP_NOTIFICATION)
     * @return Notification ID
     */
    public String sendNotification(String recipientId, String message, String type) {
        // TODO: Implement actual notification sending logic
        String notificationId = "NOTIF-" + System.currentTimeMillis();
        System.out.println("Sending " + type + " to " + recipientId + ": " + message);
        return notificationId;
    }
}
