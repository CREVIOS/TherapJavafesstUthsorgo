package com.uthsorgo.healthplan;

import com.uthsorgo.healthplan.models.*;
import java.util.UUID;

/**
 * Product class for Personalized Health Plan Builder Pattern
 * Represents a complete personalized health plan with all components
 */
public class PersonalizedHealthPlan {
    
    private String planId;
    private String patientId;
    private DietaryPlan dietaryPlan;
    private ExercisePlan exercisePlan;
    private MedicationSchedule medicationSchedule;
    private CulturalAdaptations culturalAdaptations;
    private MonitoringPlan monitoringPlan;
    private boolean isActive;
    
    // Constructor
    public PersonalizedHealthPlan() {
        this.planId = "";
        this.patientId = "";
        this.isActive = false;
    }
    
    // Getters and Setters
    public String getPlanId() {
        return planId;
    }
    
    public void setPlanId(String planId) {
        this.planId = planId != null ? planId : "";
    }
    
    public String getPatientId() {
        return patientId;
    }
    
    public void setPatientId(String patientId) {
        this.patientId = patientId != null ? patientId : "";
    }
    
    public DietaryPlan getDietaryPlan() {
        return dietaryPlan;
    }
    
    public void setDietaryPlan(DietaryPlan dietaryPlan) {
        this.dietaryPlan = dietaryPlan;
    }
    
    public ExercisePlan getExercisePlan() {
        return exercisePlan;
    }
    
    public void setExercisePlan(ExercisePlan exercisePlan) {
        this.exercisePlan = exercisePlan;
    }
    
    public MedicationSchedule getMedicationSchedule() {
        return medicationSchedule;
    }
    
    public void setMedicationSchedule(MedicationSchedule medicationSchedule) {
        this.medicationSchedule = medicationSchedule;
    }
    
    public CulturalAdaptations getCulturalAdaptations() {
        return culturalAdaptations;
    }
    
    public void setCulturalAdaptations(CulturalAdaptations culturalAdaptations) {
        this.culturalAdaptations = culturalAdaptations;
    }
    
    public MonitoringPlan getMonitoringPlan() {
        return monitoringPlan;
    }
    
    public void setMonitoringPlan(MonitoringPlan monitoringPlan) {
        this.monitoringPlan = monitoringPlan;
    }
    
    public boolean isActive() {
        return isActive;
    }
    
    public void setActive(boolean active) {
        isActive = active;
    }
    
    // Core Methods defined in the design
    
    /**
     * Activates the health plan and initiates all components
     * Connects with medication management, monitoring systems
     */
    public void activatePlan() {
        // TODO: Implement plan activation logic
        // - Validate all plan components
        // - Initialize monitoring systems
        // - Start medication reminders
        // - Set up dietary tracking
        // - Begin exercise program
        // - Configure cultural adaptations
        
        this.isActive = true;
        System.out.println("Health plan activated for patient: " + patientId);
    }
    
    /**
     * Creates progress report for healthcare providers
     * Content: Adherence metrics, health outcomes, recommendations
     * @return HealthReport with progress data
     */
    public HealthReport generateReport() {
        // TODO: Implement report generation logic
        // - Collect adherence data from all plan components
        // - Analyze health outcome trends
        // - Generate personalized recommendations
        // - Calculate overall progress metrics
        
        HealthReport report = new HealthReport();
        report.setReportId(UUID.randomUUID().toString());
        report.setPlanId(this.planId);
        report.setPatientId(this.patientId);
        
        // Basic report structure for now
        report.setOverallProgress("Health plan progress report generated");
        
        return report;
    }
    
    /**
     * Modifies plan for Ramadan fasting period
     * Adaptations: Medication timing, meal schedules, exercise adjustments
     */
    public void adaptForRamadan() {
        // TODO: Implement Ramadan adaptations
        // - Adjust medication timing for fasting hours
        // - Modify meal plans for Suhur and Iftar
        // - Reschedule exercise for appropriate times
        // - Update monitoring schedules
        // - Configure prayer time considerations
        
        if (dietaryPlan != null) {
            dietaryPlan.setRamadanAdapted(true);
        }
        
        if (medicationSchedule != null) {
            medicationSchedule.setRamadanAdapted(true);
        }
        
        if (culturalAdaptations != null) {
            culturalAdaptations.setRamadanAdjustments(true);
        }
        
        System.out.println("Health plan adapted for Ramadan for patient: " + patientId);
    }
}