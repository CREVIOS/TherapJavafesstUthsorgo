package com.uthsorgo.diagnostic;

import com.uthsorgo.diagnostic.enums.InputType;
import com.uthsorgo.diagnostic.enums.UrgencyLevel;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

/**
 * Concrete Product for Text Assessment in Factory Method Pattern
 * Handles text-based diagnostic input using NLP processing
 */
public class TextAssessment implements DiagnosticAssessment {
    
    private final String assessmentId;
    private final String patientId;
    private final InputType inputType;
    private final UrgencyLevel urgencyLevel;
    private String diagnosis;
    
    // Additional Text-specific attributes
    private final String textContent;
    private List<String> keywords;
    
    // Constructor
    public TextAssessment(String assessmentId, String patientId, String textContent) {
        this.assessmentId = assessmentId;
        this.patientId = patientId;
        this.inputType = InputType.TEXT;
        this.textContent = textContent;
        this.keywords = new ArrayList<>();
        this.urgencyLevel = UrgencyLevel.MILD; // Default, will be determined by AI
        this.diagnosis = "";
    }
    
    // Getters for essential attributes
    @Override
    public String getAssessmentId() {
        return assessmentId;
    }
    
    @Override
    public String getPatientId() {
        return patientId;
    }
    
    @Override
    public InputType getInputType() {
        return inputType;
    }
    
    @Override
    public UrgencyLevel getUrgencyLevel() {
        return urgencyLevel;
    }
    
    @Override
    public String getDiagnosis() {
        return diagnosis;
    }
    
    // Text-specific getters
    public String getTextContent() {
        return textContent;
    }
    
    public List<String> getKeywords() {
        return keywords;
    }
    
    // Implemented interface methods
    @Override
    public void processInput() {
        // TODO: Implement text processing using Gemini 2.5 Pro for NLP
        extractKeywords();
        parseSymptoms();
    }
    
    @Override
    public String generateDiagnosis() {
        // TODO: Implement AI diagnosis generation using processed text
        // Uses Gemini 2.5 Pro for natural language processing
        this.diagnosis = "Preliminary diagnosis based on text analysis";
        return this.diagnosis;
    }
    
    @Override
    public List<String> getRecommendations() {
        List<String> recommendations = new ArrayList<>();
        // TODO: Generate recommendations based on text analysis
        recommendations.add("Schedule follow-up appointment");
        recommendations.add("Monitor symptoms for 24-48 hours");
        return recommendations;
    }
    
    // Text-specific methods
    public void extractKeywords() {
        // TODO: Implement NLP processing for symptom identification
        // Uses Gemini 2.5 Pro for natural language processing
        if (textContent != null && !textContent.isEmpty()) {
            // Basic keyword extraction for now
            String[] words = textContent.toLowerCase().split("\\s+");
            keywords = Arrays.asList(words);
        }
    }
    
    public void parseSymptoms() {
        // TODO: Implement symptom parsing from extracted keywords
        // Analyze keywords for medical symptoms and conditions
    }
}