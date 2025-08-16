package com.uthsorgo.mediator;

/**
 * Component for Provider Responses in Mediator Pattern
 * Represents provider responses in the healthcare coordination system
 */
public class ProviderResponse extends Component {
    
    private String providerId;
    private String availability;
    private String response;
    private String responseType;
    
    // Constructor
    public ProviderResponse(HealthcareMediator mediator, String providerId, String availability, String response) {
        super(mediator);
        this.providerId = providerId;
        this.availability = availability;
        this.response = response;
        this.responseType = "STANDARD";
    }
    
    // Getters and Setters
    public String getProviderId() {
        return providerId;
    }
    
    public void setProviderId(String providerId) {
        this.providerId = providerId;
    }
    
    public String getAvailability() {
        return availability;
    }
    
    public void setAvailability(String availability) {
        this.availability = availability;
    }
    
    public String getResponse() {
        return response;
    }
    
    public void setResponse(String response) {
        this.response = response;
    }
    
    public String getResponseType() {
        return responseType;
    }
    
    public void setResponseType(String responseType) {
        this.responseType = responseType;
    }
    
    /**
     * Sends provider response through mediator
     * Processes provider responses and updates patient
     */
    public void sendResponse() {
        // TODO: Implement response sending logic
        // - Validate response data
        // - Send response through mediator
        // - Update provider availability
        
        System.out.println("Provider " + providerId + " sending response: " + response);
        
        if (mediator != null) {
            mediator.notify(this, "RESPONSE_SENT");
        }
    }
    
    /**
     * Receives patient requests via mediator
     * Manages bidirectional communication between patients and providers
     * @param request Patient request to process
     */
    public void receiveRequest(PatientRequest request) {
        // TODO: Implement request handling logic
        // - Process patient request
        // - Check provider availability
        // - Generate appropriate response
        
        System.out.println("Provider " + providerId + " received request from patient " + request.getPatientId());
        
        // Auto-generate response based on availability
        if ("AVAILABLE".equals(availability)) {
            this.response = "Available for consultation";
            this.responseType = "ACCEPTANCE";
        } else {
            this.response = "Currently unavailable";
            this.responseType = "DECLINE";
        }
        
        if (mediator != null) {
            mediator.notify(this, "REQUEST_PROCESSED");
        }
    }
    
    /**
     * Gets response information for mediator processing
     * @return String formatted response information
     */
    public String getResponseInfo() {
        return String.format("ProviderResponse[ProviderId=%s, Availability=%s, Response=%s, Type=%s]",
                           providerId, availability, response, responseType);
    }
}