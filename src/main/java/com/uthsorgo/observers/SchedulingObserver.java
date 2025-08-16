package com.uthsorgo.observers;

import com.uthsorgo.events.AppointmentEvent;
import com.uthsorgo.events.EventPriority;
import com.uthsorgo.events.HealthcareEvent;
import com.uthsorgo.events.HealthcareEventObserver;
import com.uthsorgo.services.SchedulingService;

/**
 * Observer that handles appointment scheduling events
 * Manages appointment lifecycle and scheduling operations
 */
public class SchedulingObserver implements HealthcareEventObserver {
    
    private final SchedulingService schedulingService;
    
    public SchedulingObserver(SchedulingService schedulingService) {
        this.schedulingService = schedulingService;
    }
    
    @Override
    public void onEvent(HealthcareEvent event) {
        if (event instanceof AppointmentEvent) {
            AppointmentEvent appointmentEvent = (AppointmentEvent) event;
            handleAppointmentEvent(appointmentEvent);
        }
    }
    
    @Override
    public String[] getInterestedEventTypes() {
        return new String[]{
            AppointmentEvent.APPOINTMENT_SCHEDULED,
            AppointmentEvent.APPOINTMENT_CANCELLED,
            AppointmentEvent.APPOINTMENT_MODIFIED,
            AppointmentEvent.APPOINTMENT_REMINDER
        };
    }
    
    @Override
    public String getObserverName() {
        return "SchedulingObserver";
    }
    
    @Override
    public boolean canHandle(EventPriority priority) {
        // Handle all appointment priorities
        return true;
    }
    
    private void handleAppointmentEvent(AppointmentEvent event) {
        try {
            switch (event.getEventType()) {
                case AppointmentEvent.APPOINTMENT_SCHEDULED:
                    handleScheduledAppointment(event);
                    break;
                case AppointmentEvent.APPOINTMENT_CANCELLED:
                    handleCancelledAppointment(event);
                    break;
                case AppointmentEvent.APPOINTMENT_MODIFIED:
                    handleModifiedAppointment(event);
                    break;
                case AppointmentEvent.APPOINTMENT_REMINDER:
                    handleAppointmentReminder(event);
                    break;
                default:
                    System.out.println("SchedulingObserver: Unknown appointment event type: " + 
                                     event.getEventType());
            }
        } catch (Exception e) {
            System.err.println("SchedulingObserver: Failed to handle appointment event " + 
                             event.getEventId() + ": " + e.getMessage());
        }
    }
    
    private void handleScheduledAppointment(AppointmentEvent event) {
        String appointmentId = schedulingService.createAppointment(
            event.getPatientId(),
            event.getProviderId(),
            event.getAppointmentTime(),
            event.getAppointmentType()
        );
        
        System.out.println("SchedulingObserver: Created appointment " + appointmentId + 
                         " for event " + event.getEventId());
    }
    
    private void handleCancelledAppointment(AppointmentEvent event) {
        boolean cancelled = schedulingService.cancelAppointment(
            event.getPatientId(),
            event.getProviderId(),
            event.getAppointmentTime()
        );
        
        System.out.println("SchedulingObserver: Cancelled appointment for event " + 
                         event.getEventId() + " - Success: " + cancelled);
    }
    
    private void handleModifiedAppointment(AppointmentEvent event) {
        boolean modified = schedulingService.modifyAppointment(
            event.getPatientId(),
            event.getProviderId(),
            event.getAppointmentTime(),
            event.getAppointmentType()
        );
        
        System.out.println("SchedulingObserver: Modified appointment for event " + 
                         event.getEventId() + " - Success: " + modified);
    }
    
    private void handleAppointmentReminder(AppointmentEvent event) {
        schedulingService.sendReminder(
            event.getPatientId(),
            event.getProviderId(),
            event.getAppointmentTime()
        );
        
        System.out.println("SchedulingObserver: Sent reminder for event " + event.getEventId());
    }
}
