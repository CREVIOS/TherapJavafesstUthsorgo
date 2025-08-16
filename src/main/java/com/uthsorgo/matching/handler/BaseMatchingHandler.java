package com.uthsorgo.matching.handler;

import com.uthsorgo.matching.MatchingRequest;

/**
 * Base Handler for Patient-Provider Matching Chain of Responsibility Pattern
 * Provides common chain functionality and template for concrete handlers
 */
public abstract class BaseMatchingHandler implements MatchingHandler {
    
    protected MatchingHandler nextHandler;
    
    /**
     * Sets next handler in chain for method chaining
     * Returns handler for fluent interface building
     * @param handler Next handler in the chain
     * @return MatchingHandler for method chaining
     */
    @Override
    public MatchingHandler setNext(MatchingHandler handler) {
        this.nextHandler = handler;
        return handler;
    }
    
    /**
     * Main chain processing method
     * Process: Calls canHandle() → doHandle() → forwards to next handler
     * Flow Control: Stops chain if request fully handled
     * @param request MatchingRequest to process
     * @return Processed MatchingRequest with accumulated results
     */
    @Override
    public MatchingRequest handle(MatchingRequest request) {
        // Check if this handler can process the request
        if (canHandle(request)) {
            // Process the request with handler-specific logic
            request = doHandle(request);
        }
        
        // If request is fully handled or no next handler, return
        if (request.isHandled() || nextHandler == null) {
            return request;
        }
        
        // Forward to next handler in chain
        return nextHandler.handle(request);
    }
    
    /**
     * Handler-specific processing logic
     * Each concrete handler implements matching logic
     * @param request MatchingRequest to process
     * @return Processed MatchingRequest
     */
    protected abstract MatchingRequest doHandle(MatchingRequest request);
    
    /**
     * Determines if handler should process this request
     * Prevents unnecessary processing and optimizes chain
     * @param request MatchingRequest to evaluate
     * @return Boolean indicating if handler can process request
     */
    protected abstract Boolean canHandle(MatchingRequest request);
}