package com.uthsorgo.healthplan.builder;

import com.uthsorgo.healthplan.PersonalizedHealthPlan;
import com.uthsorgo.healthplan.models.*;
import java.util.List;

/**
 * Builder Interface for Personalized Health Plan Builder Pattern
 * Defines the contract for building PersonalizedHealthPlan objects step-by-step
 */
public interface HealthPlanBuilder {
    
    /**
     * Configures dietary recommendations
     * Cultural Integration: Bangladesh cuisine preferences, halal requirements
     * Medical Integration: Dietary restrictions based on medical conditions
     * @param foods List of recommended foods
     * @param restrictions List of dietary restrictions
     * @return HealthPlanBuilder instance for method chaining
     */
    HealthPlanBuilder setDietaryPlan(List<String> foods, List<String> restrictions);
    
    /**
     * Sets exercise routines appropriate for Bangladesh climate
     * Considerations: Monsoon seasons, urban constraints, cultural preferences
     * @param activities List of exercise activities
     * @param frequency Exercise frequency schedule
     * @return HealthPlanBuilder instance for method chaining
     */
    HealthPlanBuilder setExercisePlan(List<String> activities, String frequency);
    
    /**
     * Integrates medication management with health plan
     * Links with Medication Management Builder Pattern
     * @param schedule MedicationSchedule for integrated management
     * @return HealthPlanBuilder instance for method chaining
     */
    HealthPlanBuilder setMedicationSchedule(MedicationSchedule schedule);
    
    /**
     * Applies Bangladesh-specific cultural considerations
     * Examples: Prayer time accommodations, family meal structures, traditional practices
     * @param adaptations CulturalAdaptations for Bangladesh context
     * @return HealthPlanBuilder instance for method chaining
     */
    HealthPlanBuilder setCulturalAdaptations(CulturalAdaptations adaptations);
    
    /**
     * Establishes health monitoring schedule
     * Connects with Real-time Health Monitoring
     * @param frequency Monitoring frequency schedule
     * @param metrics List of health metrics to monitor
     * @return HealthPlanBuilder instance for method chaining
     */
    HealthPlanBuilder setMonitoringPlan(String frequency, List<String> metrics);
    
    /**
     * Constructs final PersonalizedHealthPlan object
     * Validates plan completeness and component integration
     * @return Complete PersonalizedHealthPlan instance
     */
    PersonalizedHealthPlan build();
    
    /**
     * Clears builder state for reuse
     * Enables builder object reuse for multiple health plan creation
     */
    void reset();
}