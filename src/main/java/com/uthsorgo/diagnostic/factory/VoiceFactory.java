package com.uthsorgo.diagnostic.factory;

import com.uthsorgo.diagnostic.DiagnosticAssessment;
import com.uthsorgo.diagnostic.VoiceAssessment;
import java.util.UUID;

/**
 * Concrete Creator for Voice Assessment in Factory Method Pattern
 * Creates VoiceAssessment instances for voice-based diagnostic input
 */
public class VoiceFactory extends DiagnosticFactory {
    
    /**
     * Factory Method implementation for creating VoiceAssessment
     * Handles type-specific input validation and object creation
     * @param patientId Patient identifier for the assessment
     * @param input Voice input data (should be String representing audio path)
     * @return VoiceAssessment instance
     */
    @Override
    public DiagnosticAssessment createAssessment(String patientId, Object input) {
        // Validate input type
        if (!(input instanceof String)) {
            throw new IllegalArgumentException("Voice assessment requires String input (audio file path)");
        }
        
        String audioPath = (String) input;
        
        // Validate voice-specific requirements
        if (!validateVoiceInput(audioPath)) {
            throw new IllegalArgumentException("Invalid voice input for assessment");
        }
        
        // Generate unique assessment ID
        String assessmentId = UUID.randomUUID().toString();
        
        // Create and return VoiceAssessment instance
        return new VoiceAssessment(assessmentId, patientId, audioPath);
    }
    
    /**
     * Voice-specific input validation
     * @param audioPath Path to the audio file
     * @return Boolean indicating validation success
     */
    private Boolean validateVoiceInput(String audioPath) {
        // TODO: Implement voice-specific validation logic
        // - Check audio file path validity and accessibility
        // - Validate audio format (MP3, WAV, M4A, etc.)
        // - Check audio quality and duration
        // - Verify audio file size constraints
        // - Check for audio clarity and noise levels
        
        if (audioPath == null || audioPath.trim().isEmpty()) {
            return false;
        }
        
        // Basic file extension validation
        String[] supportedFormats = {".mp3", ".wav", ".m4a", ".aac", ".ogg"};
        boolean isValidFormat = false;
        String lowerPath = audioPath.toLowerCase();
        
        for (String format : supportedFormats) {
            if (lowerPath.endsWith(format)) {
                isValidFormat = true;
                break;
            }
        }
        
        return isValidFormat;
    }
}