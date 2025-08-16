package com.uthsorgo.mediator;

/**
 * Mediator Interface for Healthcare Coordination Mediator Pattern
 * Defines the contract for coordinating healthcare components
 */
public interface HealthcareMediator {
    
    /**
     * Receives notifications from components
     * Central communication hub for all healthcare components
     * @param sender Component sending the notification
     * @param event Event type or message
     */
    void notify(Component sender, String event);
    
    /**
     * Orchestrates complex healthcare requests
     * Determines required services and coordinates their interaction
     * @param request Healthcare request to coordinate
     */
    void coordinateRequest(Object request);
}