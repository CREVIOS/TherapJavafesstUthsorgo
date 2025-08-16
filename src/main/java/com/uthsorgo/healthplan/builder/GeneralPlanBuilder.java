package com.uthsorgo.healthplan.builder;

import com.uthsorgo.healthplan.PersonalizedHealthPlan;
import com.uthsorgo.healthplan.models.*;
import java.util.List;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.UUID;

/**
 * Concrete Builder for General Wellness Health Plan
 * Specialization: General wellness and preventive care
 * Focus: Balanced nutrition, regular exercise, preventive screenings
 * Monitoring: Basic vitals, weight management, general health metrics
 */
public class GeneralPlanBuilder implements HealthPlanBuilder {
    
    private PersonalizedHealthPlan healthPlan;
    
    // Constructor
    public GeneralPlanBuilder() {
        this.healthPlan = new PersonalizedHealthPlan();
    }
    
    @Override
    public HealthPlanBuilder setDietaryPlan(List<String> foods, List<String> restrictions) {
        // Create balanced dietary plan with Bangladesh considerations
        List<String> balancedFoods = new ArrayList<>();
        if (foods != null) {
            balancedFoods.addAll(foods);
        }
        
        // Add balanced nutrition foods suitable for Bangladesh
        balancedFoods.addAll(Arrays.asList(
            "Rice (moderate portions)", "Fish", "Chicken", "Lentils (Dal)", 
            "Vegetables (all varieties)", "Fruits (seasonal)", "Milk", 
            "Eggs", "Nuts", "Whole grains"
        ));
        
        List<String> generalRestrictions = new ArrayList<>();
        if (restrictions != null) {
            generalRestrictions.addAll(restrictions);
        }
        
        // Add general health restrictions
        generalRestrictions.addAll(Arrays.asList(
            "Excessive fried foods", "Too much sugar", "Processed foods", 
            "Excessive salt", "Junk food", "Carbonated drinks"
        ));
        
        DietaryPlan dietaryPlan = new DietaryPlan();
        dietaryPlan.setRecommendedFoods(balancedFoods);
        dietaryPlan.setRestrictedFoods(generalRestrictions);
        dietaryPlan.setCulturalAdaptations("Balanced Bengali cuisine with portion control");
        dietaryPlan.setHalalCompliant(true);
        dietaryPlan.setSpecialNotes("Focus on variety, moderation, and traditional cooking methods");
        
        healthPlan.setDietaryPlan(dietaryPlan);
        return this;
    }
    
    @Override
    public HealthPlanBuilder setExercisePlan(List<String> activities, String frequency) {
        // Create general fitness exercise plan
        List<String> generalExercises = new ArrayList<>();
        if (activities != null) {
            generalExercises.addAll(activities);
        }
        
        // Add general fitness activities suitable for Bangladesh
        generalExercises.addAll(Arrays.asList(
            "Walking", "Jogging", "Cycling", "Swimming", "Yoga", 
            "Dancing", "Sports (cricket, football)", "Gardening"
        ));
        
        List<String> monsoonAlternatives = Arrays.asList(
            "Indoor exercises", "Home yoga", "Stair climbing", 
            "Dancing", "Bodyweight exercises"
        );
        
        ExercisePlan exercisePlan = new ExercisePlan();
        exercisePlan.setActivities(generalExercises);
        exercisePlan.setFrequency(frequency != null ? frequency : "150 minutes per week");
        exercisePlan.setIntensity("Moderate to vigorous");
        exercisePlan.setMonsoonAlternatives(monsoonAlternatives);
        exercisePlan.setIndoorOptions(true);
        exercisePlan.setCulturalConsiderations("Flexible timing around work, family, and prayer schedules");
        exercisePlan.setSpecialInstructions("Start gradually and increase intensity over time");
        
        healthPlan.setExercisePlan(exercisePlan);
        return this;
    }
    
    @Override
    public HealthPlanBuilder setMedicationSchedule(MedicationSchedule schedule) {
        // Configure general medication considerations
        if (schedule != null) {
            schedule.setPrayerTimeAlignment(true);
            schedule.setMealTimeAlignment(true);
            schedule.setSpecialInstructions("Follow prescribed medication schedule and dosage");
        }
        
        healthPlan.setMedicationSchedule(schedule);
        return this;
    }
    
    @Override
    public HealthPlanBuilder setCulturalAdaptations(CulturalAdaptations adaptations) {
        // Set general cultural adaptations for Bangladesh
        CulturalAdaptations generalAdaptations = adaptations != null ? adaptations : new CulturalAdaptations();
        
        generalAdaptations.setRamadanAdjustments(true);
        generalAdaptations.setFamilyMealStructure("Family-centered meal planning and preparation");
        generalAdaptations.setSeasonalAdjustments("Seasonal activity and dietary adjustments");
        generalAdaptations.setCommunitySupport("Community health initiatives and social support");
        generalAdaptations.setLanguagePreference("Bengali/English");
        
        healthPlan.setCulturalAdaptations(generalAdaptations);
        return this;
    }
    
    @Override
    public HealthPlanBuilder setMonitoringPlan(String frequency, List<String> metrics) {
        // Create general health monitoring plan
        List<String> generalMetrics = new ArrayList<>();
        if (metrics != null) {
            generalMetrics.addAll(metrics);
        }
        
        // Add general health monitoring metrics
        generalMetrics.addAll(Arrays.asList(
            "Weight", "Blood pressure", "Heart rate", "BMI", 
            "Basic blood tests", "Preventive screenings"
        ));
        
        MonitoringPlan monitoringPlan = new MonitoringPlan();
        monitoringPlan.setFrequency(frequency != null ? frequency : "Monthly basic vitals, Annual comprehensive");
        monitoringPlan.setMetrics(generalMetrics);
        monitoringPlan.setRealTimeMonitoring(false); // Basic monitoring for general wellness
        monitoringPlan.setDeviceIntegration("Basic health devices (scale, BP monitor)");
        monitoringPlan.setProviderNotifications("Annual check-up reminders and preventive care alerts");
        
        // Set general health target ranges
        monitoringPlan.getTargetRanges().put("BMI", "18.5-24.9");
        monitoringPlan.getTargetRanges().put("Blood Pressure", "<120/80 mmHg");
        monitoringPlan.getTargetRanges().put("Heart Rate", "60-100 bpm");
        
        healthPlan.setMonitoringPlan(monitoringPlan);
        return this;
    }
    
    @Override
    public PersonalizedHealthPlan build() {
        // Validate general health plan requirements
        if (healthPlan.getDietaryPlan() == null || healthPlan.getExercisePlan() == null) {
            throw new IllegalStateException("General health plan requires dietary and exercise plans");
        }
        
        // Generate plan ID
        healthPlan.setPlanId("GENERAL-" + UUID.randomUUID().toString());
        
        PersonalizedHealthPlan result = healthPlan;
        reset(); // Reset for potential reuse
        return result;
    }
    
    @Override
    public void reset() {
        this.healthPlan = new PersonalizedHealthPlan();
    }
}