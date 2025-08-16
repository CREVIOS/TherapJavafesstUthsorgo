package com.uthsorgo.events;

/**
 * Simplified observer interface for healthcare actions
 * Replaces complex event observer hierarchy
 */
public interface HealthcareActionObserver {
    
    /**
     * Called when a healthcare action needs to be handled
     * @param action The healthcare action to handle
     */
    void handleAction(HealthcareAction action);
    
    /**
     * Returns the types of actions this observer can handle
     * @return Array of action types (e.g., "SEND_NOTIFICATION", "SCHEDULE_APPOINTMENT")
     */
    String[] getHandledActionTypes();
    
    /**
     * Returns observer name for identification and logging
     */
    String getObserverName();
    
    /**
     * Determines if this observer should handle actions of given priority
     * @param priority Action priority
     * @return true if observer should handle this priority level
     */
    default boolean canHandle(EventPriority priority) {
        return true; // By default, handle all priorities
    }
}
