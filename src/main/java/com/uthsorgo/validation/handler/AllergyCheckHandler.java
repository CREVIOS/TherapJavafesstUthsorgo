package com.uthsorgo.validation.handler;

import com.uthsorgo.validation.MedicationValidationRequest;
import com.uthsorgo.validation.models.ValidationResult;
import java.util.Arrays;
import java.util.List;

/**
 * Concrete Handler for Allergy Validation
 * Prevents allergic reactions
 * Logic: Matches medication against patient allergy profile
 * Safety: Critical safety handler that stops chain if allergy detected
 */
public class AllergyCheckHandler implements ValidationHandler {
    
    private ValidationHandler nextHandler;
    
    // Mock patient allergy database - in real implementation would query patient profile
    private static final List<String> MOCK_PATIENT_ALLERGIES = Arrays.asList(
        "penicillin", "sulfa", "aspirin", "latex", "shellfish"
    );
    
    // Known cross-allergies and related substances
    private static final List<String[]> CROSS_ALLERGIES = Arrays.asList(
        new String[]{"penicillin", "amoxicillin"},
        new String[]{"penicillin", "ampicillin"},
        new String[]{"sulfa", "sulfamethoxazole"},
        new String[]{"sulfa", "furosemide"},
        new String[]{"aspirin", "ibuprofen"},
        new String[]{"aspirin", "naproxen"}
    );
    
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
     * Main validation processing method for allergy checking
     * @param request MedicationValidationRequest to validate
     * @return Processed MedicationValidationRequest with allergy validation results
     */
    @Override
    public MedicationValidationRequest validate(MedicationValidationRequest request) {
        // Perform allergy validation if applicable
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
        // Can validate if there's a medication to check
        return request != null && 
               request.getMedication() != null &&
               request.getPatientId() != null;
    }
    
    /**
     * Handler-specific validation logic for allergy checking
     * @param request MedicationValidationRequest to validate
     * @return Processed MedicationValidationRequest with allergy results
     */
    protected MedicationValidationRequest doValidate(MedicationValidationRequest request) {
        // TODO: Implement comprehensive allergy checking
        // - Query patient allergy profile from database
        // - Check direct allergies to medication
        // - Check cross-allergies and related substances
        // - Check ingredient-level allergies
        // - Consider allergy severity and type
        
        System.out.println("Checking allergies for patient: " + request.getPatientId() + 
                          " and medication: " + request.getMedication().getName());
        
        // Get patient allergies (in real implementation, would query from patient profile)
        List<String> patientAllergies = getPatientAllergies(request.getPatientId());
        
        // Check direct allergy
        ValidationResult directAllergyResult = checkDirectAllergy(request, patientAllergies);
        if (directAllergyResult != null) {
            request.addValidationResult(directAllergyResult);
            
            // Critical safety issue - stop validation chain
            if ("CRITICAL".equals(directAllergyResult.getSeverity())) {
                request.setValidationComplete(true);
                return request;
            }
        }
        
        // Check cross-allergies
        ValidationResult crossAllergyResult = checkCrossAllergies(request, patientAllergies);
        if (crossAllergyResult != null) {
            request.addValidationResult(crossAllergyResult);
            
            if ("CRITICAL".equals(crossAllergyResult.getSeverity())) {
                request.setValidationComplete(true);
                return request;
            }
        }
        
        // Check ingredient allergies
        ValidationResult ingredientAllergyResult = checkIngredientAllergies(request, patientAllergies);
        if (ingredientAllergyResult != null) {
            request.addValidationResult(ingredientAllergyResult);
        }
        
        return request;
    }
    
    /**
     * Gets patient allergies from patient profile
     * @param patientId Patient identifier
     * @return List of patient allergies
     */
    private List<String> getPatientAllergies(String patientId) {
        // TODO: Implement actual patient allergy retrieval
        // - Query patient profile database
        // - Get complete allergy history
        // - Include severity and reaction type
        // - Get family allergy history if relevant
        
        // Return mock allergies for now
        return MOCK_PATIENT_ALLERGIES;
    }
    
    /**
     * Checks for direct allergy to the medication
     * @param request MedicationValidationRequest to check
     * @param patientAllergies List of patient allergies
     * @return ValidationResult for direct allergy or null if no allergy
     */
    private ValidationResult checkDirectAllergy(MedicationValidationRequest request, List<String> patientAllergies) {
        String medicationName = request.getMedication().getName().toLowerCase();
        
        for (String allergy : patientAllergies) {
            if (medicationName.contains(allergy.toLowerCase())) {
                return new ValidationResult(
                    "DIRECT_ALLERGY",
                    false,
                    "CRITICAL",
                    String.format("ALLERGY ALERT: Patient is allergic to %s. Medication %s contains this allergen.",
                                allergy, request.getMedication().getName()),
                    "DO NOT ADMINISTER. Find alternative medication without this allergen.",
                    "AllergyCheckHandler"
                );
            }
        }
        
        return null; // No direct allergy found
    }
    
    /**
     * Checks for cross-allergies with related substances
     * @param request MedicationValidationRequest to check
     * @param patientAllergies List of patient allergies
     * @return ValidationResult for cross-allergy or null if no cross-allergy
     */
    private ValidationResult checkCrossAllergies(MedicationValidationRequest request, List<String> patientAllergies) {
        String medicationName = request.getMedication().getName().toLowerCase();
        
        for (String allergy : patientAllergies) {
            for (String[] crossAllergy : CROSS_ALLERGIES) {
                String knownAllergen = crossAllergy[0].toLowerCase();
                String relatedSubstance = crossAllergy[1].toLowerCase();
                
                // Check if patient is allergic to known allergen and medication contains related substance
                if (allergy.toLowerCase().equals(knownAllergen) && 
                    medicationName.contains(relatedSubstance)) {
                    
                    return new ValidationResult(
                        "CROSS_ALLERGY",
                        false,
                        "CRITICAL",
                        String.format("CROSS-ALLERGY ALERT: Patient allergic to %s. " +
                                    "Medication %s contains %s which may cause cross-reaction.",
                                    allergy, request.getMedication().getName(), relatedSubstance),
                        "CAUTION: Consider allergy testing or alternative medication. " +
                        "If used, monitor closely for allergic reactions.",
                        "AllergyCheckHandler"
                    );
                }
            }
        }
        
        return null; // No cross-allergy found
    }
    
    /**
     * Checks for allergies to medication ingredients
     * @param request MedicationValidationRequest to check
     * @param patientAllergies List of patient allergies
     * @return ValidationResult for ingredient allergy or null if no allergy
     */
    private ValidationResult checkIngredientAllergies(MedicationValidationRequest request, List<String> patientAllergies) {
        // TODO: Implement ingredient-level allergy checking
        // - Check active ingredients against allergies
        // - Check inactive ingredients (excipients)
        // - Check dyes, preservatives, and additives
        // - Consider manufacturing cross-contamination
        
        String activeIngredient = request.getMedication().getActiveIngredient();
        
        if (activeIngredient != null && !activeIngredient.isEmpty()) {
            for (String allergy : patientAllergies) {
                if (activeIngredient.toLowerCase().contains(allergy.toLowerCase())) {
                    return new ValidationResult(
                        "INGREDIENT_ALLERGY",
                        false,
                        "HIGH",
                        String.format("Active ingredient allergy: Patient allergic to %s, " +
                                    "found in active ingredient %s",
                                    allergy, activeIngredient),
                        "Review medication formulation and consider alternative.",
                        "AllergyCheckHandler"
                    );
                }
            }
        }
        
        return null; // No ingredient allergy found
    }
}