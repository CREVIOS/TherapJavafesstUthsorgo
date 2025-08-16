package com.uthsorgo.mediator;

/**
 * Base Component class for Mediator Pattern
 * Provides common functionality for all healthcare components
 */
public abstract class Component {
    
    protected HealthcareMediator mediator;
    
    // Constructor
    public Component(HealthcareMediator mediator) {
        this.mediator = mediator;
    }
    
    /**
     * Sets or changes the mediator
     * @param mediator New mediator instance
     */
    public void setMediator(HealthcareMediator mediator) {
        this.mediator = mediator;
    }
    
    /**
     * Gets the current mediator
     * @return Current mediator instance
     */
    public HealthcareMediator getMediator() {
        return mediator;
    }
}