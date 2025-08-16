package com.uthsorgo.healthplan.builder;

import com.uthsorgo.healthplan.PersonalizedHealthPlan;
import com.uthsorgo.healthplan.models.*;
import java.util.List;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.UUID;

/**
 * Concrete Builder for Cardiac Health Plan
 * Specialization: Heart health management
 * Dietary Focus: Low sodium, heart-healthy fish options, reduced traditional high-salt foods
 * Monitoring: Blood pressure, heart rate variability
 */
public class CardiacPlanBuilder implements HealthPlanBuilder {
    
    private PersonalizedHealthPlan healthPlan;
    
    // Constructor
    public CardiacPlanBuilder() {
        this.healthPlan = new PersonalizedHealthPlan();
    }
    
    @Override
    public HealthPlanBuilder setDietaryPlan(List<String> foods, List<String> restrictions) {
        // Create cardiac-specific dietary plan with Bangladesh considerations
        List<String> heartHealthyFoods = new ArrayList<>();
        if (foods != null) {
            heartHealthyFoods.addAll(foods);
        }
        
        // Add cardiac-friendly Bangladesh foods
        heartHealthyFoods.addAll(Arrays.asList(
            "Fish (Rui, Katla - steamed/grilled)", "Oats", "Brown rice", 
            "Green leafy vegetables", "Garlic", "Ginger", "Nuts (almonds, walnuts)",
            "Olive oil", "Low-fat yogurt", "Fruits (banana, apple, pomegranate)"
        ));
        
        List<String> cardiacRestrictions = new ArrayList<>();
        if (restrictions != null) {
            cardiacRestrictions.addAll(restrictions);
        }
        
        // Add cardiac-specific restrictions
        cardiacRestrictions.addAll(Arrays.asList(
            "High-salt foods", "Fried fish", "Pickles (Achar)", "Processed meats", 
            "Full-fat dairy", "Coconut oil (excessive)", "Trans fats", "Excess red meat"
        ));
        
        DietaryPlan dietaryPlan = new DietaryPlan();
        dietaryPlan.setRecommendedFoods(heartHealthyFoods);
        dietaryPlan.setRestrictedFoods(cardiacRestrictions);
        dietaryPlan.setCulturalAdaptations("Low-sodium Bengali cuisine with heart-healthy fish preparations");
        dietaryPlan.setHalalCompliant(true);
        dietaryPlan.setSpecialNotes("Limit salt to 2g per day, increase omega-3 rich fish");
        
        healthPlan.setDietaryPlan(dietaryPlan);
        return this;
    }
    
    @Override
    public HealthPlanBuilder setExercisePlan(List<String> activities, String frequency) {
        // Create cardiac-specific exercise plan
        List<String> cardiacExercises = new ArrayList<>();
        if (activities != null) {
            cardiacExercises.addAll(activities);
        }
        
        // Add cardiac-beneficial exercises suitable for Bangladesh
        cardiacExercises.addAll(Arrays.asList(
            "Brisk walking", "Swimming", "Cycling", "Light jogging", 
            "Cardiac yoga", "Breathing exercises"
        ));
        
        List<String> monsoonAlternatives = Arrays.asList(
            "Indoor walking", "Stair climbing", "Chair exercises", 
            "Breathing exercises", "Gentle stretching"
        );
        
        ExercisePlan exercisePlan = new ExercisePlan();
        exercisePlan.setActivities(cardiacExercises);
        exercisePlan.setFrequency(frequency != null ? frequency : "5 days a week, 30 minutes");
        exercisePlan.setIntensity("Moderate - Monitor heart rate");
        exercisePlan.setMonsoonAlternatives(monsoonAlternatives);
        exercisePlan.setIndoorOptions(true);
        exercisePlan.setCulturalConsiderations("Exercise timing to avoid extreme heat and prayer times");
        exercisePlan.setSpecialInstructions("Start slowly, monitor heart rate, stop if chest pain occurs");
        
        healthPlan.setExercisePlan(exercisePlan);
        return this;
    }
    
    @Override
    public HealthPlanBuilder setMedicationSchedule(MedicationSchedule schedule) {
        // Configure cardiac-specific medication considerations
        if (schedule != null) {
            schedule.setPrayerTimeAlignment(true);
            schedule.setMealTimeAlignment(false); // Some cardiac meds taken on empty stomach
            schedule.setSpecialInstructions("Take BP medications at same time daily. Monitor for side effects.");
        }
        
        healthPlan.setMedicationSchedule(schedule);
        return this;
    }
    
    @Override
    public HealthPlanBuilder setCulturalAdaptations(CulturalAdaptations adaptations) {
        // Set cardiac-specific cultural adaptations
        CulturalAdaptations cardiacAdaptations = adaptations != null ? adaptations : new CulturalAdaptations();
        
        cardiacAdaptations.setRamadanAdjustments(true);
        cardiacAdaptations.setFamilyMealStructure("Family cooking with reduced salt and oil");
        cardiacAdaptations.setSeasonalAdjustments("Heat wave precautions and monsoon indoor activities");
        cardiacAdaptations.setCommunitySupport("Heart patient support groups in local community");
        
        healthPlan.setCulturalAdaptations(cardiacAdaptations);
        return this;
    }
    
    @Override
    public HealthPlanBuilder setMonitoringPlan(String frequency, List<String> metrics) {
        // Create cardiac-specific monitoring plan
        List<String> cardiacMetrics = new ArrayList<>();
        if (metrics != null) {
            cardiacMetrics.addAll(metrics);
        }
        
        // Add cardiac-specific monitoring metrics
        cardiacMetrics.addAll(Arrays.asList(
            "Blood pressure", "Heart rate", "Weight", "Cholesterol", 
            "ECG", "Exercise tolerance", "Medication adherence"
        ));
        
        MonitoringPlan monitoringPlan = new MonitoringPlan();
        monitoringPlan.setFrequency(frequency != null ? frequency : "Daily BP, Weekly weight, Monthly comprehensive");
        monitoringPlan.setMetrics(cardiacMetrics);
        monitoringPlan.setRealTimeMonitoring(true);
        monitoringPlan.setDeviceIntegration("BP monitor, heart rate monitor, smart scale");
        monitoringPlan.setProviderNotifications("Alert for BP >140/90 or symptoms");
        
        // Set target ranges for cardiac health
        monitoringPlan.getTargetRanges().put("Blood Pressure", "<140/90 mmHg");
        monitoringPlan.getTargetRanges().put("Heart Rate", "60-100 bpm");
        monitoringPlan.getTargetRanges().put("Weight", "Maintain stable weight");
        
        healthPlan.setMonitoringPlan(monitoringPlan);
        return this;
    }
    
    @Override
    public PersonalizedHealthPlan build() {
        // Validate cardiac health plan requirements
        if (healthPlan.getDietaryPlan() == null || healthPlan.getMonitoringPlan() == null) {
            throw new IllegalStateException("Cardiac health plan requires dietary plan and monitoring plan");
        }
        
        // Generate plan ID
        healthPlan.setPlanId("CARDIAC-" + UUID.randomUUID().toString());
        
        PersonalizedHealthPlan result = healthPlan;
        reset(); // Reset for potential reuse
        return result;
    }
    
    @Override
    public void reset() {
        this.healthPlan = new PersonalizedHealthPlan();
    }
}