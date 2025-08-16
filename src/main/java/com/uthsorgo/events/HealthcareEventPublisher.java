package com.uthsorgo.events;

import java.util.*;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CopyOnWriteArrayList;

/**
 * Central event publisher for healthcare events
 * Manages observers and publishes events to interested parties
 * Thread-safe implementation for concurrent healthcare operations
 */
public class HealthcareEventPublisher {
    
    private final Map<String, List<HealthcareEventObserver>> observersByEventType;
    private final List<HealthcareEventObserver> allEventObservers;
    
    public HealthcareEventPublisher() {
        this.observersByEventType = new ConcurrentHashMap<>();
        this.allEventObservers = new CopyOnWriteArrayList<>();
    }
    
    /**
     * Registers an observer for specific event types
     * @param observer Observer to register
     */
    public void registerObserver(HealthcareEventObserver observer) {
        String[] interestedTypes = observer.getInterestedEventTypes();
        
        if (interestedTypes.length == 0) {
            // Observer interested in all events
            allEventObservers.add(observer);
        } else {
            // Register for specific event types
            for (String eventType : interestedTypes) {
                observersByEventType.computeIfAbsent(eventType, key -> new CopyOnWriteArrayList<>())
                                   .add(observer);
            }
        }
        
        System.out.println("Registered observer: " + observer.getObserverName() + 
                          " for events: " + Arrays.toString(interestedTypes));
    }
    
    /**
     * Unregisters an observer from all event types
     * @param observer Observer to unregister
     */
    public void unregisterObserver(HealthcareEventObserver observer) {
        // Remove from all event types
        observersByEventType.values().forEach(list -> list.remove(observer));
        allEventObservers.remove(observer);
        
        System.out.println("Unregistered observer: " + observer.getObserverName());
    }
    
    /**
     * Publishes an event to all interested observers
     * @param event Event to publish
     */
    public void publishEvent(HealthcareEvent event) {
        if (event == null) {
            return;
        }
        
        System.out.println("Publishing event: " + event.getEventType() + " - " + event.getDescription());
        
        // Notify observers interested in all events
        notifyObservers(allEventObservers, event);
        
        // Notify observers interested in this specific event type
        List<HealthcareEventObserver> specificObservers = observersByEventType.get(event.getEventType());
        if (specificObservers != null) {
            notifyObservers(specificObservers, event);
        }
    }
    
    /**
     * Publishes multiple events in order of priority
     * @param events List of events to publish
     */
    public void publishEvents(List<HealthcareEvent> events) {
        if (events == null || events.isEmpty()) {
            return;
        }
        
        // Sort by priority (critical first)
        events.sort(Comparator.comparing(HealthcareEvent::getPriority));
        
        for (HealthcareEvent event : events) {
            publishEvent(event);
        }
    }
    
    /**
     * Gets count of registered observers for an event type
     * @param eventType Event type to check
     * @return Number of observers
     */
    public int getObserverCount(String eventType) {
        List<HealthcareEventObserver> observers = observersByEventType.get(eventType);
        int specificCount = observers != null ? observers.size() : 0;
        return specificCount + allEventObservers.size();
    }
    
    /**
     * Gets all registered event types
     * @return Set of event types
     */
    public Set<String> getRegisteredEventTypes() {
        return new HashSet<>(observersByEventType.keySet());
    }
    
    private void notifyObservers(List<HealthcareEventObserver> observers, HealthcareEvent event) {
        for (HealthcareEventObserver observer : observers) {
            try {
                if (observer.canHandle(event.getPriority())) {
                    observer.onEvent(event);
                }
            } catch (Exception e) {
                System.err.println("Error notifying observer " + observer.getObserverName() + 
                                 ": " + e.getMessage());
            }
        }
    }
}
