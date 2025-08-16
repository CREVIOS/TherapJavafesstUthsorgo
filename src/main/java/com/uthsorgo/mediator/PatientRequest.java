package com.uthsorgo.mediator;

/**
 * Component for Patient Requests in Mediator Pattern
 * Represents patient requests in the healthcare coordination system
 */
public class PatientRequest extends Component {
    
    private String patientId;
    private String requestType;
    private String urgency;
    private String requestDetails;
    
    // Constructor
    public PatientRequest(HealthcareMediator mediator, String patientId, String requestType, String urgency) {
        super(mediator);
        this.patientId = patientId;
        this.requestType = requestType;
        this.urgency = urgency;
        this.requestDetails = "";
    }
    
    // Getters and Setters
    public String getPatientId() {
        return patientId;
    }
    
    public void setPatientId(String patientId) {
        this.patientId = patientId;
    }
    
    public String getRequestType() {
        return requestType;
    }
    
    public void setRequestType(String requestType) {
        this.requestType = requestType;
    }
    
    public String getUrgency() {
        return urgency;
    }
    
    public void setUrgency(String urgency) {
        this.urgency = urgency;
    }
    
    public String getRequestDetails() {
        return requestDetails;
    }
    
    public void setRequestDetails(String requestDetails) {
        this.requestDetails = requestDetails;
    }
    
    /**
     * Submits patient request through mediator
     * Sends request through mediator for coordination
     */
    public void submitRequest() {
        // TODO: Implement request submission logic
        // - Validate request data
        // - Send request through mediator
        // - Handle request confirmation
        
        System.out.println("Patient " + patientId + " submitting " + requestType + " request");
        
        if (mediator != null) {
            mediator.notify(this, "REQUEST_SUBMITTED");
            mediator.coordinateRequest(this);
        }
    }
    
    /**
     * Receives status updates via mediator
     * @param update Status update message
     */
    public void receiveUpdate(String update) {
        // TODO: Implement update handling logic
        // - Process status updates
        // - Notify patient of changes
        // - Update request status
        
        System.out.println("Patient " + patientId + " received update: " + update);
        
        if (mediator != null) {
            mediator.notify(this, "UPDATE_RECEIVED: " + update);
        }
    }
    
    /**
     * Gets request information for mediator processing
     * @return String formatted request information
     */
    public String getRequestInfo() {
        return String.format("PatientRequest[PatientId=%s, Type=%s, Urgency=%s, Details=%s]",
                           patientId, requestType, urgency, requestDetails);
    }
}