package com.uthsorgo.events;

/**
 * Enum representing event priority levels for healthcare operations
 * Used to determine notification urgency and processing order
 */
public enum EventPriority {
    CRITICAL(1),    // Emergency situations, system failures
    HIGH(2),        // Urgent medical alerts, appointment conflicts
    MEDIUM(3),      // Routine notifications, schedule updates
    LOW(4);         // General information, system updates
    
    private final int level;
    
    EventPriority(int level) {
        this.level = level;
    }
    
    public int getLevel() {
        return level;
    }
    
    /**
     * Determines if this priority is higher than another
     */
    public boolean isHigherThan(EventPriority other) {
        return this.level < other.level;
    }
}
