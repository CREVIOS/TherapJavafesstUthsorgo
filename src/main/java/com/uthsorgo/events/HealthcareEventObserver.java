package com.uthsorgo.events;

/**
 * Observer interface for healthcare events
 * Implementations handle specific aspects like notifications, logging, scheduling
 */
public interface HealthcareEventObserver {
    
    /**
     * Called when a healthcare event occurs
     * @param event The healthcare event to handle
     */
    void onEvent(HealthcareEvent event);
    
    /**
     * Returns the types of events this observer is interested in
     * @return Array of event types (e.g., "APPOINTMENT_SCHEDULED", "NOTIFICATION_SENT")
     */
    String[] getInterestedEventTypes();
    
    /**
     * Returns observer name for identification and logging
     */
    String getObserverName();
    
    /**
     * Determines if this observer should handle events of given priority
     * @param priority Event priority
     * @return true if observer should handle this priority level
     */
    default boolean canHandle(EventPriority priority) {
        return true; // By default, handle all priorities
    }
}
