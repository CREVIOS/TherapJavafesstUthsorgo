package com.uthsorgo.matching.handler;

import com.uthsorgo.matching.MatchingRequest;
import com.uthsorgo.matching.enums.UrgencyLevel;
import com.uthsorgo.matching.models.Provider;
import java.util.Arrays;
import java.util.List;

/**
 * Concrete Handler for Urgency-based Provider Matching
 * Processes emergency and urgent requests first
 * Logic: CRITICAL → emergency providers, URGENT → expedited matching, ROUTINE → normal flow
 * Chain Control: Emergency requests may bypass other handlers
 */
public class UrgencyHandler extends BaseMatchingHandler {
    
    /**
     * Determines if handler should process this request
     * Processes all requests but with different priority logic
     * @param request MatchingRequest to evaluate
     * @return Boolean indicating if handler can process request
     */
    @Override
    protected Boolean canHandle(MatchingRequest request) {
        // UrgencyHandler can handle all requests but applies different logic based on urgency
        return request != null && request.getUrgencyLevel() != null;
    }
    
    /**
     * Handler-specific processing logic for urgency-based matching
     * Implements urgency-specific provider matching logic
     * @param request MatchingRequest to process
     * @return Processed MatchingRequest with urgency-appropriate providers
     */
    @Override
    protected MatchingRequest doHandle(MatchingRequest request) {
        // TODO: Implement urgency-based provider matching logic
        // - CRITICAL: Find emergency providers, trauma specialists
        // - URGENT: Find available providers with quick response time
        // - ROUTINE: Normal provider matching process
        
        UrgencyLevel urgency = request.getUrgencyLevel();
        
        switch (urgency) {
            case CRITICAL -> handleCriticalRequest(request);
            case URGENT -> handleUrgentRequest(request);
            case ROUTINE -> handleRoutineRequest(request);
        }
        
        return request;
    }
    
    /**
     * Handles critical emergency requests
     * Finds emergency providers and trauma specialists
     * @param request MatchingRequest with CRITICAL urgency
     */
    private void handleCriticalRequest(MatchingRequest request) {
        // TODO: Implement critical emergency provider matching
        // - Search for emergency medicine specialists
        // - Find 24/7 available providers
        // - Prioritize trauma centers and emergency departments
        // - Consider nearest hospitals with emergency facilities
        
        // Mock emergency providers for now
        List<Provider> emergencyProviders = Arrays.asList(
            new Provider("EMG001", "Dr. Emergency Specialist", "Emergency Medicine", 
                        request.getLocation(), true, "emergency@hospital.com", 4.8),
            new Provider("EMG002", "Trauma Center", "Trauma Surgery", 
                        request.getLocation(), true, "trauma@hospital.com", 4.9)
        );
        
        for (Provider provider : emergencyProviders) {
            request.addMatchedProvider(provider);
        }
        
        // Note: Handled status is computed automatically based on matched providers
    }
    
    /**
     * Handles urgent requests requiring quick response
     * Finds available providers with expedited scheduling
     * @param request MatchingRequest with URGENT urgency
     */
    private void handleUrgentRequest(MatchingRequest request) {
        // TODO: Implement urgent provider matching
        // - Find providers with same-day availability
        // - Prioritize providers with quick response history
        // - Consider telemedicine options for immediate consultation
        // - Check provider availability within next 4-6 hours
        
        System.out.println("Processing urgent request for patient: " + request.getPatientId());
        // Implementation would search for urgent care providers
    }
    
    /**
     * Handles routine requests with normal priority
     * Standard provider matching process
     * @param request MatchingRequest with ROUTINE urgency
     */
    private void handleRoutineRequest(MatchingRequest request) {
        // TODO: Implement routine provider matching
        // - Normal scheduling priority
        // - Consider provider preferences and ratings
        // - Allow for appointment scheduling within reasonable timeframe
        // - Optimize for patient preferences and convenience
        
        System.out.println("Processing routine request for patient: " + request.getPatientId());
        // Implementation would use standard matching criteria
    }
}