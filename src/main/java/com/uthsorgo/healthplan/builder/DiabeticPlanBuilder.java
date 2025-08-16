package com.uthsorgo.healthplan.builder;

import com.uthsorgo.healthplan.PersonalizedHealthPlan;
import com.uthsorgo.healthplan.models.*;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.UUID;

/**
 * Concrete Builder for Diabetic Health Plan
 * Specialization: Diabetes management with Bangladesh dietary considerations
 * Dietary Focus: Low sugar, rice alternatives, traditional diabetic-friendly foods
 * Monitoring: Glucose monitoring, HbA1c tracking
 */
public class DiabeticPlanBuilder implements HealthPlanBuilder {
    
    private PersonalizedHealthPlan healthPlan;
    
    // Constructor
    public DiabeticPlanBuilder() {
        this.healthPlan = new PersonalizedHealthPlan();
    }
    
    @Override
    public HealthPlanBuilder setDietaryPlan(List<String> foods, List<String> restrictions) {
        // Create diabetic-specific dietary plan with Bangladesh considerations
        List<String> diabeticFriendlyFoods = new ArrayList<>();
        if (foods != null) {
            diabeticFriendlyFoods.addAll(foods);
        }
        
        // Add diabetic-specific Bangladesh foods
        diabeticFriendlyFoods.addAll(Arrays.asList(
            "Brown rice", "Bitter gourd (Karela)", "Fish curry (low oil)", 
            "Lentils (Dal)", "Green leafy vegetables", "Cucumber", "Tomatoes"
        ));
        
        List<String> diabeticRestrictions = new ArrayList<>();
        if (restrictions != null) {
            diabeticRestrictions.addAll(restrictions);
        }
        
        // Add diabetic-specific restrictions
        diabeticRestrictions.addAll(Arrays.asList(
            "White rice", "Sweets (Roshogolla, Sandesh)", "Sugary drinks", 
            "Fried foods", "High-carb snacks", "Refined flour products"
        ));
        
        DietaryPlan dietaryPlan = new DietaryPlan();
        dietaryPlan.setRecommendedFoods(diabeticFriendlyFoods);
        dietaryPlan.setRestrictedFoods(diabeticRestrictions);
        dietaryPlan.setCulturalAdaptations("Adapted for Bengali diabetic diet with traditional alternatives");
        dietaryPlan.setHalalCompliant(true); // Default for Bangladesh
        
        healthPlan.setDietaryPlan(dietaryPlan);
        return this;
    }
    
    @Override
    public HealthPlanBuilder setExercisePlan(List<String> activities, String frequency) {
        // Create diabetic-specific exercise plan
        List<String> diabeticExercises = new ArrayList<>();
        if (activities != null) {
            diabeticExercises.addAll(activities);
        }
        
        // Add diabetic-beneficial exercises suitable for Bangladesh
        diabeticExercises.addAll(Arrays.asList(
            "Morning walk", "Yoga", "Swimming", "Cycling", "Light aerobics"
        ));
        
        List<String> monsoonAlternatives = Arrays.asList(
            "Indoor yoga", "Stair climbing", "Home exercises", "Stretching routines"
        );
        
        ExercisePlan exercisePlan = new ExercisePlan();
        exercisePlan.setActivities(diabeticExercises);
        exercisePlan.setFrequency(frequency != null ? frequency : "Daily 30 minutes");
        exercisePlan.setIntensity("Moderate");
        exercisePlan.setMonsoonAlternatives(monsoonAlternatives);
        exercisePlan.setIndoorOptions(true);
        exercisePlan.setCulturalConsiderations("Exercise timing adjusted for prayer times and meal schedules");
        
        healthPlan.setExercisePlan(exercisePlan);
        return this;
    }
    
    @Override
    public HealthPlanBuilder setMedicationSchedule(MedicationSchedule schedule) {
        // Configure diabetic-specific medication considerations
        if (schedule != null) {
            schedule.setPrayerTimeAlignment(true);
            schedule.setMealTimeAlignment(true); // Important for diabetic medications
            schedule.setSpecialInstructions("Take medications before meals. Monitor blood sugar regularly.");
        }
        
        healthPlan.setMedicationSchedule(schedule);
        return this;
    }
    
    @Override
    public HealthPlanBuilder setCulturalAdaptations(CulturalAdaptations adaptations) {
        // Set diabetic-specific cultural adaptations
        CulturalAdaptations diabeticAdaptations = adaptations != null ? adaptations : new CulturalAdaptations();
        
        diabeticAdaptations.setRamadanAdjustments(true);
        diabeticAdaptations.setFamilyMealStructure("Family meal planning with diabetic considerations");
        diabeticAdaptations.setSeasonalAdjustments("Monsoon and festival season dietary adjustments");
        
        healthPlan.setCulturalAdaptations(diabeticAdaptations);
        return this;
    }
    
    @Override
    public HealthPlanBuilder setMonitoringPlan(String frequency, List<String> metrics) {
        // Create diabetic-specific monitoring plan
        List<String> diabeticMetrics = new ArrayList<>();
        if (metrics != null) {
            diabeticMetrics.addAll(metrics);
        }
        
        // Add diabetic-specific monitoring metrics
        diabeticMetrics.addAll(Arrays.asList(
            "Blood glucose", "HbA1c", "Blood pressure", "Weight", "Foot examination"
        ));
        
        MonitoringPlan monitoringPlan = new MonitoringPlan();
        monitoringPlan.setFrequency(frequency != null ? frequency : "Daily glucose, Monthly comprehensive");
        monitoringPlan.setMetrics(diabeticMetrics);
        monitoringPlan.setRealTimeMonitoring(true);
        monitoringPlan.setDeviceIntegration("Glucose meter, BP monitor");
        monitoringPlan.setProviderNotifications("Alert for glucose levels outside target range");
        
        healthPlan.setMonitoringPlan(monitoringPlan);
        return this;
    }
    
    @Override
    public PersonalizedHealthPlan build() {
        // Validate diabetic health plan requirements
        if (healthPlan.getDietaryPlan() == null || healthPlan.getMonitoringPlan() == null) {
            throw new IllegalStateException("Diabetic health plan requires dietary plan and monitoring plan");
        }
        
        // Generate plan ID
        healthPlan.setPlanId("DIABETIC-" + UUID.randomUUID().toString());
        
        PersonalizedHealthPlan result = healthPlan;
        reset(); // Reset for potential reuse
        return result;
    }
    
    @Override
    public void reset() {
        this.healthPlan = new PersonalizedHealthPlan();
    }
}