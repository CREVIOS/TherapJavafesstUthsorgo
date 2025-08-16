package com.uthsorgo.diagnostic;

import com.uthsorgo.diagnostic.enums.InputType;
import com.uthsorgo.diagnostic.enums.UrgencyLevel;
import java.util.List;

/**
 * Product Interface for AI Diagnostic Assessment Factory Method Pattern
 * Defines the core contract that all diagnostic assessment types must implement
 */
public interface DiagnosticAssessment {
    
    // Essential Attributes getters
    String getAssessmentId();
    String getPatientId();
    InputType getInputType();
    UrgencyLevel getUrgencyLevel();
    String getDiagnosis();
    
    // Core Methods defined in the design
    
    /**
     * Processes the specific input type (text/image/voice)
     * Each concrete class handles input processing differently
     * Connects with appropriate AI services (MedLM, Gemini Nano)
     */
    void processInput();
    
    /**
     * Uses AI to generate preliminary medical diagnosis
     * Analyzes processed input against medical knowledge bases
     * @return Structured diagnosis string for healthcare provider review
     */
    String generateDiagnosis();
    

    
    /**
     * Provides actionable next steps based on assessment
     * Links with Coordination system for provider matching
     * @return List of immediate actions, follow-up requirements, emergency protocols
     */
    List<String> getRecommendations();
}