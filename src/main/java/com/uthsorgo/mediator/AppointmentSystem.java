package com.uthsorgo.mediator;

import java.util.ArrayList;
import java.util.List;

/**
 * Component for Appointment System in Mediator Pattern
 * Manages appointment lifecycle and participant notifications
 */
public class AppointmentSystem extends Component {
    
    private String appointmentId;
    private String status;
    private List<String> participants;
    private String appointmentDetails;
    
    // Constructor
    public AppointmentSystem(HealthcareMediator mediator, String appointmentId) {
        super(mediator);
        this.appointmentId = appointmentId;
        this.status = "PENDING";
        this.participants = new ArrayList<>();
        this.appointmentDetails = "";
    }
    
    // Getters and Setters
    public String getAppointmentId() {
        return appointmentId;
    }
    
    public void setAppointmentId(String appointmentId) {
        this.appointmentId = appointmentId;
    }
    
    public String getStatus() {
        return status;
    }
    
    public void setStatus(String status) {
        this.status = status;
    }
    
    public List<String> getParticipants() {
        return participants;
    }
    
    public void setParticipants(List<String> participants) {
        this.participants = participants != null ? new ArrayList<>(participants) : new ArrayList<>();
    }
    
    public String getAppointmentDetails() {
        return appointmentDetails;
    }
    
    public void setAppointmentDetails(String appointmentDetails) {
        this.appointmentDetails = appointmentDetails;
    }
    
    /**
     * Updates appointment status through mediator
     * Manages complete appointment lifecycle
     */
    public void updateStatus(String newStatus) {
        // TODO: Implement status update logic
        // - Validate status transition
        // - Update appointment status
        // - Notify participants of change
        // - Log status change for audit
        
        String oldStatus = this.status;
        this.status = newStatus;
        
        System.out.println("Appointment " + appointmentId + " status changed from " + oldStatus + " to " + newStatus);
        
        if (mediator != null) {
            mediator.notify(this, "STATUS_UPDATED: " + oldStatus + " -> " + newStatus);
        }
        
        // Notify all participants of status change
        notifyParties("Appointment status updated to: " + newStatus);
    }
    
    /**
     * Notifies participants via mediator
     * Coordinates multiple systems through single interface
     * @param message Notification message for participants
     */
    public void notifyParties(String message) {
        // TODO: Implement participant notification logic
        // - Send notifications to all participants
        // - Use appropriate notification channels
        // - Handle notification failures
        // - Log notification activities
        
        System.out.println("Notifying " + participants.size() + " participants: " + message);
        
        for (String participant : participants) {
            System.out.println("Sending notification to " + participant + ": " + message);
        }
        
        if (mediator != null) {
            mediator.notify(this, "PARTICIPANTS_NOTIFIED: " + message);
        }
    }
    
    /**
     * Adds participant to appointment
     * @param participantId Participant to add
     */
    public void addParticipant(String participantId) {
        if (participantId != null && !participants.contains(participantId)) {
            participants.add(participantId);
            
            if (mediator != null) {
                mediator.notify(this, "PARTICIPANT_ADDED: " + participantId);
            }
        }
    }
    
    /**
     * Removes participant from appointment
     * @param participantId Participant to remove
     */
    public void removeParticipant(String participantId) {
        if (participants.remove(participantId)) {
            if (mediator != null) {
                mediator.notify(this, "PARTICIPANT_REMOVED: " + participantId);
            }
        }
    }
    
    /**
     * Gets appointment information for mediator processing
     * @return String formatted appointment information
     */
    public String getAppointmentInfo() {
        return String.format("AppointmentSystem[Id=%s, Status=%s, Participants=%s, Details=%s]",
                           appointmentId, status, participants, appointmentDetails);
    }
}