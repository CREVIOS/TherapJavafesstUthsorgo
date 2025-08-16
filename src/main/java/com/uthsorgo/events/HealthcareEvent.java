package com.uthsorgo.events;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.Map;

/**
 * Base class for all healthcare events in the observer pattern
 * Represents events that trigger notifications and other actions
 */
public abstract class HealthcareEvent {
    
    private final String eventId;
    private final String eventType;
    private final String sourceId;
    private final LocalDateTime timestamp;
    private final Map<String, Object> eventData;
    
    public HealthcareEvent(String eventType, String sourceId) {
        this.eventId = "EVENT-" + System.currentTimeMillis();
        this.eventType = eventType;
        this.sourceId = sourceId;
        this.timestamp = LocalDateTime.now();
        this.eventData = new HashMap<>();
    }
    
    // Getters
    public String getEventId() {
        return eventId;
    }
    
    public String getEventType() {
        return eventType;
    }
    
    public String getSourceId() {
        return sourceId;
    }
    
    public LocalDateTime getTimestamp() {
        return timestamp;
    }
    
    public Map<String, Object> getEventData() {
        return eventData;
    }
    
    // Helper methods
    public void addData(String key, Object value) {
        eventData.put(key, value);
    }
    
    public Object getData(String key) {
        return eventData.get(key);
    }
    
    /**
     * Abstract method to get event description for logging
     */
    public abstract String getDescription();
    
    /**
     * Abstract method to determine event priority for notification ordering
     */
    public abstract EventPriority getPriority();
    
    @Override
    public String toString() {
        return String.format("HealthcareEvent{id='%s', type='%s', source='%s', timestamp=%s}",
                eventId, eventType, sourceId, timestamp);
    }
}
