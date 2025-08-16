package com.uthsorgo.events;

import java.util.*;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CopyOnWriteArrayList;

/**
 * Simplified action publisher for healthcare actions
 * Manages observers and publishes actions to interested parties
 * Thread-safe implementation for concurrent healthcare operations
 */
public class HealthcareActionPublisher {
    
    private final Map<String, List<HealthcareActionObserver>> observersByActionType;
    private final List<HealthcareActionObserver> allActionObservers;
    
    public HealthcareActionPublisher() {
        this.observersByActionType = new ConcurrentHashMap<>();
        this.allActionObservers = new CopyOnWriteArrayList<>();
    }
    
    /**
     * Registers an observer for specific action types
     * @param observer Observer to register
     */
    public void registerObserver(HealthcareActionObserver observer) {
        String[] handledTypes = observer.getHandledActionTypes();
        
        if (handledTypes.length == 0) {
            // Observer handles all actions
            allActionObservers.add(observer);
        } else {
            // Register for specific action types
            for (String actionType : handledTypes) {
                observersByActionType.computeIfAbsent(actionType, k -> new CopyOnWriteArrayList<>())
                                   .add(observer);
            }
        }
        
        System.out.println("Registered observer: " + observer.getObserverName() + 
                          " for actions: " + Arrays.toString(handledTypes));
    }
    
    /**
     * Unregisters an observer from all action types
     * @param observer Observer to unregister
     */
    public void unregisterObserver(HealthcareActionObserver observer) {
        allActionObservers.remove(observer);
        observersByActionType.values().forEach(list -> list.remove(observer));
        
        System.out.println("Unregistered observer: " + observer.getObserverName());
    }
    
    /**
     * Publishes an action to all interested observers
     * @param action Action to publish
     */
    public void publishAction(HealthcareAction action) {
        if (action == null) {
            throw new IllegalArgumentException("Action cannot be null");
        }
        
        System.out.println("Publishing action: " + action.getActionType() + 
                          " [" + action.getActionId() + "] with priority " + action.getPriority());
        
        // Notify specific observers
        List<HealthcareActionObserver> specificObservers = observersByActionType.get(action.getActionType());
        if (specificObservers != null) {
            notifyObservers(specificObservers, action);
        }
        
        // Notify observers that handle all actions
        notifyObservers(allActionObservers, action);
    }
    
    /**
     * Gets count of registered observers for an action type
     * @param actionType Action type to check
     * @return Number of observers
     */
    public int getObserverCount(String actionType) {
        List<HealthcareActionObserver> observers = observersByActionType.get(actionType);
        int specificCount = observers != null ? observers.size() : 0;
        return specificCount + allActionObservers.size();
    }
    
    /**
     * Gets all registered action types
     * @return Set of action types
     */
    public Set<String> getRegisteredActionTypes() {
        return new HashSet<>(observersByActionType.keySet());
    }
    
    private void notifyObservers(List<HealthcareActionObserver> observers, HealthcareAction action) {
        for (HealthcareActionObserver observer : observers) {
            try {
                if (observer.canHandle(action.getPriority())) {
                    observer.handleAction(action);
                }
            } catch (Exception e) {
                System.err.println("Error notifying observer " + observer.getObserverName() + 
                                 ": " + e.getMessage());
            }
        }
    }
}
