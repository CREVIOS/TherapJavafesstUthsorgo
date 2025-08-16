package com.uthsorgo.matching.handler;

import com.uthsorgo.matching.MatchingRequest;

/**
 * Handler Interface for Patient-Provider Matching Chain of Responsibility Pattern
 * Defines the contract for handling patient-provider matching requests
 */
public interface MatchingHandler {
    
    /**
     * Sets next handler in chain for method chaining
     * Returns handler for fluent interface building
     * @param handler Next handler in the chain
     * @return MatchingHandler for method chaining
     */
    MatchingHandler setNext(MatchingHandler handler);
    
    /**
     * Main chain processing method
     * Calls canHandle() → doHandle() → forwards to next handler
     * Flow Control: Stops chain if request fully handled
     * @param request MatchingRequest to process
     * @return Processed MatchingRequest with accumulated results
     */
    MatchingRequest handle(MatchingRequest request);
}