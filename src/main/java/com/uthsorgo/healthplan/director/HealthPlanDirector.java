package com.uthsorgo.healthplan.director;

import java.util.Arrays;
import java.util.List;

import com.uthsorgo.healthplan.PersonalizedHealthPlan;
import com.uthsorgo.healthplan.builder.HealthPlanBuilder;
import com.uthsorgo.healthplan.models.CulturalAdaptations;
import com.uthsorgo.healthplan.models.MedicationSchedule;

/**
 * Director for Personalized Health Plan Builder Pattern
 * Orchestrates the construction of different types of health plans
 */
public class HealthPlanDirector {
    
    private HealthPlanBuilder builder;
    
    // Constructor
    public HealthPlanDirector(HealthPlanBuilder builder) {
        this.builder = builder;
    }
    
    /**
     * Changes the builder instance
     * @param builder New HealthPlanBuilder to use
     */
    public void changeBuilder(HealthPlanBuilder builder) {
        this.builder = builder;
    }
    
    /**
     * Creates comprehensive diabetes management plan
     * Steps: Diabetic-specific dietary plan → glucose monitoring → cultural adaptations → build
     * @param patientId Patient identifier
     * @param culturalAdaptations Cultural preferences
     * @return PersonalizedHealthPlan for diabetes management
     */
    public PersonalizedHealthPlan constructDiabeticPlan(String patientId, CulturalAdaptations culturalAdaptations) {
        builder.reset();
        
        // Set patient ID
        PersonalizedHealthPlan plan = new PersonalizedHealthPlan();
        plan.setPatientId(patientId);
        
        // Diabetic dietary plan with Bangladesh-specific foods
        List<String> diabeticFoods = Arrays.asList(
            "Brown rice", "Fish", "Bitter gourd", "Green vegetables", "Lentils"
        );
        List<String> diabeticRestrictions = Arrays.asList(
            "White rice", "Sweets", "Fried foods", "Sugary drinks"
        );
        builder.setDietaryPlan(diabeticFoods, diabeticRestrictions);
        
        // Diabetic exercise plan
        List<String> diabeticExercises = Arrays.asList(
            "Walking", "Swimming", "Yoga", "Light aerobics"
        );
        builder.setExercisePlan(diabeticExercises, "Daily 30 minutes");
        
        // Cultural adaptations for diabetic care
        if (culturalAdaptations != null) {
            builder.setCulturalAdaptations(culturalAdaptations);
        }
        
        // Diabetic monitoring plan
        List<String> diabeticMetrics = Arrays.asList(
            "Blood glucose", "HbA1c", "Weight", "Blood pressure"
        );
        builder.setMonitoringPlan("Daily glucose monitoring", diabeticMetrics);
        
        PersonalizedHealthPlan result = builder.build();
        result.setPatientId(patientId);
        return result;
    }
    
    /**
     * Creates heart health management plan
     * Steps: Cardiac dietary plan → BP monitoring → exercise plan → build
     * @param patientId Patient identifier
     * @param medicationSchedule Existing medication schedule
     * @return PersonalizedHealthPlan for cardiac care
     */
    public PersonalizedHealthPlan constructCardiacPlan(String patientId, MedicationSchedule medicationSchedule) {
        builder.reset();
        
        // Cardiac dietary plan with low-sodium Bangladesh foods
        List<String> cardiacFoods = Arrays.asList(
            "Steamed fish", "Brown rice", "Green vegetables", "Nuts", "Fruits"
        );
        List<String> cardiacRestrictions = Arrays.asList(
            "High-salt foods", "Fried foods", "Processed meats", "Full-fat dairy"
        );
        builder.setDietaryPlan(cardiacFoods, cardiacRestrictions);
        
        // Cardiac exercise plan
        List<String> cardiacExercises = Arrays.asList(
            "Brisk walking", "Swimming", "Cycling", "Breathing exercises"
        );
        builder.setExercisePlan(cardiacExercises, "5 days a week, 30 minutes");
        
        // Medication schedule for cardiac patients
        if (medicationSchedule != null) {
            builder.setMedicationSchedule(medicationSchedule);
        }
        
        // Cardiac monitoring plan
        List<String> cardiacMetrics = Arrays.asList(
            "Blood pressure", "Heart rate", "Weight", "Cholesterol"
        );
        builder.setMonitoringPlan("Daily BP monitoring", cardiacMetrics);
        
        PersonalizedHealthPlan result = builder.build();
        result.setPatientId(patientId);
        return result;
    }
    
    /**
     * Creates general wellness and preventive care plan
     * Steps: Balanced diet → general exercise → routine monitoring → build
     * @param patientId Patient identifier
     * @param culturalAdaptations Cultural preferences
     * @return PersonalizedHealthPlan for general wellness
     */
    public PersonalizedHealthPlan constructGeneralWellnessPlan(String patientId, CulturalAdaptations culturalAdaptations) {
        builder.reset();
        
        // Balanced dietary plan
        List<String> balancedFoods = Arrays.asList(
            "Rice", "Fish", "Chicken", "Vegetables", "Fruits", "Lentils"
        );
        List<String> generalRestrictions = Arrays.asList(
            "Excessive fried foods", "Junk food", "Too much sugar"
        );
        builder.setDietaryPlan(balancedFoods, generalRestrictions);
        
        // General exercise plan
        List<String> generalExercises = Arrays.asList(
            "Walking", "Jogging", "Yoga", "Swimming", "Sports"
        );
        builder.setExercisePlan(generalExercises, "150 minutes per week");
        
        // Cultural adaptations
        if (culturalAdaptations != null) {
            builder.setCulturalAdaptations(culturalAdaptations);
        }
        
        // General monitoring plan
        List<String> generalMetrics = Arrays.asList(
            "Weight", "Blood pressure", "Basic blood tests"
        );
        builder.setMonitoringPlan("Monthly monitoring", generalMetrics);
        
        PersonalizedHealthPlan result = builder.build();
        result.setPatientId(patientId);
        return result;
    }
    
    /**
     * Creates Ramadan-adapted health plan
     * Special consideration for fasting period with adjusted meal and exercise timing
     * @param patientId Patient identifier
     * @param baseCondition Base health condition (diabetic, cardiac, general)
     * @return PersonalizedHealthPlan adapted for Ramadan
     */
    public PersonalizedHealthPlan constructRamadanAdaptedPlan(String patientId, String baseCondition) {
        // First construct base plan based on condition
        PersonalizedHealthPlan basePlan;
        switch (baseCondition.toLowerCase()) {
            case "diabetic":
                basePlan = constructDiabeticPlan(patientId, null);
                break;
            case "cardiac":
                basePlan = constructCardiacPlan(patientId, null);
                break;
            default:
                basePlan = constructGeneralWellnessPlan(patientId, null);
                break;
        }
        
        // Adapt the plan for Ramadan
        basePlan.adaptForRamadan();
        
        return basePlan;
    }
    
    /**
     * Creates emergency health plan with minimal but essential components
     * For rapid deployment in emergency or temporary situations
     * @param patientId Patient identifier
     * @param criticalMetrics Critical health metrics to monitor
     * @return Basic PersonalizedHealthPlan for emergency use
     */
    public PersonalizedHealthPlan constructEmergencyPlan(String patientId, List<String> criticalMetrics) {
        builder.reset();
        
        // Basic dietary guidance
        List<String> basicFoods = Arrays.asList("Rice", "Dal", "Vegetables", "Water");
        List<String> avoidFoods = Arrays.asList("Junk food", "Excessive oil");
        builder.setDietaryPlan(basicFoods, avoidFoods);
        
        // Basic monitoring with critical metrics
        builder.setMonitoringPlan("As needed", criticalMetrics);
        
        PersonalizedHealthPlan result = builder.build();
        result.setPatientId(patientId);
        return result;
    }
}