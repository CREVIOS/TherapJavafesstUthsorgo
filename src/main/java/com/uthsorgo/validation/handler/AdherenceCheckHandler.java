package com.uthsorgo.validation.handler;

import com.uthsorgo.validation.MedicationValidationRequest;
import com.uthsorgo.validation.models.ValidationResult;

/**
 * Concrete Handler for Medication Adherence Validation
 * Validates medication adherence patterns
 * Logic: Checks for missed doses, adherence history, timing conflicts
 * Integration: Links with patient medication history and behavioral patterns
 */
public class AdherenceCheckHandler implements ValidationHandler {
    
    private ValidationHandler nextHandler;
    
    /**
     * Sets next handler in validation chain for method chaining
     * @param handler Next handler in the validation chain
     * @return ValidationHandler for method chaining
     */
    @Override
    public ValidationHandler setNext(ValidationHandler handler) {
        this.nextHandler = handler;
        return handler;
    }
    
    /**
     * Main validation processing method for adherence checking
     * @param request MedicationValidationRequest to validate
     * @return Processed MedicationValidationRequest with adherence validation results
     */
    @Override
    public MedicationValidationRequest validate(MedicationValidationRequest request) {
        // Perform adherence validation if applicable
        if (canValidate(request)) {
            request = doValidate(request);
        }
        
        // If validation is complete or critical issue found, stop chain
        if (request.isValidationComplete() || nextHandler == null) {
            return request;
        }
        
        // Forward to next handler in chain
        return nextHandler.validate(request);
    }
    
    /**
     * Determines if handler should process this request
     * @param request MedicationValidationRequest to evaluate
     * @return Boolean indicating if handler can process request
     */
    protected Boolean canValidate(MedicationValidationRequest request) {
        // Can validate if patient has medication history to check adherence against
        return request != null && 
               request.getPatientId() != null && 
               !request.getCurrentMedications().isEmpty();
    }
    
    /**
     * Handler-specific validation logic for adherence checking
     * @param request MedicationValidationRequest to validate
     * @return Processed MedicationValidationRequest with adherence results
     */
    protected MedicationValidationRequest doValidate(MedicationValidationRequest request) {
        // TODO: Implement adherence validation logic
        // - Check patient medication history
        // - Analyze adherence patterns
        // - Identify timing conflicts with existing medications
        // - Validate against behavioral patterns
        
        System.out.println("Checking medication adherence for patient: " + request.getPatientId());
        
        // Check for timing conflicts
        ValidationResult timingResult = checkTimingConflicts(request);
        if (timingResult != null) {
            request.addValidationResult(timingResult);
        }
        
        // Check adherence history
        ValidationResult adherenceResult = checkAdherenceHistory(request);
        if (adherenceResult != null) {
            request.addValidationResult(adherenceResult);
        }
        
        // Check for medication burden
        ValidationResult burdenResult = checkMedicationBurden(request);
        if (burdenResult != null) {
            request.addValidationResult(burdenResult);
        }
        
        return request;
    }
    
    /**
     * Checks for timing conflicts between new and existing medications
     * @param request MedicationValidationRequest to check
     * @return ValidationResult for timing conflicts or null if no issues
     */
    private ValidationResult checkTimingConflicts(MedicationValidationRequest request) {
        // TODO: Implement timing conflict detection
        // - Check if new medication timing conflicts with existing ones
        // - Identify medications that need to be taken separately
        // - Check for meal timing requirements
        
        // Mock validation - check if frequency might cause conflicts
        String newMedFrequency = request.getMedication().getFrequency();
        
        for (var currentMed : request.getCurrentMedications()) {
            if (newMedFrequency.equals(currentMed.getFrequency()) && 
                currentMed.getFrequency().contains("twice daily")) {
                
                return new ValidationResult(
                    "TIMING_CONFLICT",
                    false,
                    "MEDIUM",
                    "Potential timing conflict with existing medication: " + currentMed.getName(),
                    "Schedule medications at different times to avoid conflicts",
                    "AdherenceCheckHandler"
                );
            }
        }
        
        return null; // No timing conflicts found
    }
    
    /**
     * Checks patient's medication adherence history
     * @param request MedicationValidationRequest to check
     * @return ValidationResult for adherence history or null if no issues
     */
    private ValidationResult checkAdherenceHistory(MedicationValidationRequest request) {
        // TODO: Implement adherence history analysis
        // - Analyze past adherence patterns
        // - Check for missed dose patterns
        // - Identify factors affecting adherence
        
        // Mock validation - simulate adherence check
        if (request.getCurrentMedications().size() > 5) {
            return new ValidationResult(
                "ADHERENCE_RISK",
                true,
                "MEDIUM",
                "Patient has complex medication regimen which may affect adherence",
                "Consider medication management support and adherence aids",
                "AdherenceCheckHandler"
            );
        }
        
        return null; // No adherence concerns
    }
    
    /**
     * Checks for medication burden (too many medications)
     * @param request MedicationValidationRequest to check
     * @return ValidationResult for medication burden or null if acceptable
     */
    private ValidationResult checkMedicationBurden(MedicationValidationRequest request) {
        // TODO: Implement medication burden assessment
        // - Count total medications
        // - Assess complexity of regimen
        // - Consider patient's ability to manage medications
        
        int totalMedications = request.getCurrentMedications().size() + 1; // +1 for new medication
        
        if (totalMedications > 10) {
            return new ValidationResult(
                "MEDICATION_BURDEN",
                false,
                "HIGH",
                "High medication burden detected: " + totalMedications + " medications",
                "Review medication necessity and consider deprescribing opportunities",
                "AdherenceCheckHandler"
            );
        } else if (totalMedications > 7) {
            return new ValidationResult(
                "MEDICATION_BURDEN",
                true,
                "MEDIUM",
                "Moderate medication burden: " + totalMedications + " medications",
                "Monitor adherence and provide medication management support",
                "AdherenceCheckHandler"
            );
        }
        
        return null; // Acceptable medication burden
    }
}