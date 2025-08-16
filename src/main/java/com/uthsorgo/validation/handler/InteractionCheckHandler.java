package com.uthsorgo.validation.handler;

import com.uthsorgo.validation.MedicationValidationRequest;
import com.uthsorgo.validation.models.Medication;
import com.uthsorgo.validation.models.ValidationResult;
import java.util.Arrays;
import java.util.List;

/**
 * Concrete Handler for Drug Interaction Validation
 * Identifies drug-drug interactions
 * Logic: Cross-references new medication against current medications
 * Database: Uses pharmaceutical interaction database for safety checking
 */
public class InteractionCheckHandler implements ValidationHandler {
    
    private ValidationHandler nextHandler;
    
    // Mock interaction database - in real implementation would be external service
    private static final List<String[]> KNOWN_INTERACTIONS = Arrays.asList(
        new String[]{"Warfarin", "Aspirin", "CRITICAL", "Increased bleeding risk"},
        new String[]{"Metformin", "Contrast", "HIGH", "Risk of lactic acidosis"},
        new String[]{"Digoxin", "Furosemide", "MEDIUM", "Electrolyte imbalance risk"},
        new String[]{"Atorvastatin", "Simvastatin", "MEDIUM", "Duplicate therapy"}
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
     * Main validation processing method for interaction checking
     * @param request MedicationValidationRequest to validate
     * @return Processed MedicationValidationRequest with interaction validation results
     */
    @Override
    public MedicationValidationRequest validate(MedicationValidationRequest request) {
        // Perform interaction validation if applicable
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
        // Can validate if there's a new medication and current medications to check against
        return request != null && 
               request.getMedication() != null && 
               !request.getCurrentMedications().isEmpty();
    }
    
    /**
     * Handler-specific validation logic for drug interaction checking
     * @param request MedicationValidationRequest to validate
     * @return Processed MedicationValidationRequest with interaction results
     */
    protected MedicationValidationRequest doValidate(MedicationValidationRequest request) {
        // TODO: Implement comprehensive drug interaction checking
        // - Query pharmaceutical interaction database
        // - Check drug-drug interactions
        // - Check drug-food interactions
        // - Check contraindications
        // - Analyze interaction mechanisms and severity
        
        System.out.println("Checking drug interactions for: " + request.getMedication().getName());
        
        Medication newMedication = request.getMedication();
        
        // Check interactions with each current medication
        for (Medication currentMed : request.getCurrentMedications()) {
            ValidationResult interactionResult = checkDrugInteraction(newMedication, currentMed);
            if (interactionResult != null) {
                request.addValidationResult(interactionResult);
                
                // Stop validation if critical interaction found
                if ("CRITICAL".equals(interactionResult.getSeverity())) {
                    request.setValidationComplete(true);
                    break;
                }
            }
        }
        
        // Check for duplicate therapy
        ValidationResult duplicateResult = checkDuplicateTherapy(newMedication, request.getCurrentMedications());
        if (duplicateResult != null) {
            request.addValidationResult(duplicateResult);
        }
        
        return request;
    }
    
    /**
     * Checks for drug-drug interaction between two medications
     * @param newMedication New medication being added
     * @param currentMedication Existing medication
     * @return ValidationResult for interaction or null if no interaction
     */
    private ValidationResult checkDrugInteraction(Medication newMedication, Medication currentMedication) {
        // TODO: Implement sophisticated interaction checking
        // - Query interaction database by drug names and active ingredients
        // - Check interaction mechanisms (pharmacokinetic, pharmacodynamic)
        // - Consider dosage and timing factors
        // - Check patient-specific risk factors
        
        String newMedName = newMedication.getName().toLowerCase();
        String currentMedName = currentMedication.getName().toLowerCase();
        
        // Check against known interactions database
        for (String[] interaction : KNOWN_INTERACTIONS) {
            String drug1 = interaction[0].toLowerCase();
            String drug2 = interaction[1].toLowerCase();
            String severity = interaction[2];
            String description = interaction[3];
            
            if ((newMedName.contains(drug1) && currentMedName.contains(drug2)) ||
                (newMedName.contains(drug2) && currentMedName.contains(drug1))) {
                
                boolean isValid = !"CRITICAL".equals(severity);
                String recommendation = generateInteractionRecommendation(severity, description);
                
                return new ValidationResult(
                    "DRUG_INTERACTION",
                    isValid,
                    severity,
                    String.format("Interaction detected between %s and %s: %s", 
                                newMedication.getName(), currentMedication.getName(), description),
                    recommendation,
                    "InteractionCheckHandler"
                );
            }
        }
        
        return null; // No known interaction found
    }
    
    /**
     * Checks for duplicate therapy (same therapeutic class)
     * @param newMedication New medication being added
     * @param currentMedications List of current medications
     * @return ValidationResult for duplicate therapy or null if no duplication
     */
    private ValidationResult checkDuplicateTherapy(Medication newMedication, List<Medication> currentMedications) {
        // TODO: Implement duplicate therapy detection
        // - Check therapeutic class/category
        // - Check active ingredients
        // - Check mechanism of action
        // - Allow appropriate combinations vs duplicates
        
        String newMedName = newMedication.getName().toLowerCase();
        
        for (Medication currentMed : currentMedications) {
            String currentMedName = currentMed.getName().toLowerCase();
            
            // Check for same medication
            if (newMedName.equals(currentMedName)) {
                return new ValidationResult(
                    "DUPLICATE_MEDICATION",
                    false,
                    "HIGH",
                    "Duplicate medication detected: " + newMedication.getName(),
                    "Review medication list to avoid duplication",
                    "InteractionCheckHandler"
                );
            }
            
            // Check for same therapeutic class (simplified check)
            if (areSameTherapeuticClass(newMedName, currentMedName)) {
                return new ValidationResult(
                    "DUPLICATE_THERAPY",
                    true,
                    "MEDIUM",
                    String.format("Potential duplicate therapy: %s and %s", 
                                newMedication.getName(), currentMed.getName()),
                    "Review therapeutic necessity of both medications",
                    "InteractionCheckHandler"
                );
            }
        }
        
        return null; // No duplicate therapy detected
    }
    
    /**
     * Generates appropriate recommendation based on interaction severity
     * @param severity Interaction severity level
     * @param description Interaction description
     * @return String recommendation
     */
    private String generateInteractionRecommendation(String severity, String description) {
        switch (severity) {
            case "CRITICAL":
                return "CONTRAINDICATED: Do not use these medications together. Consider alternative therapy.";
            case "HIGH":
                return "USE WITH CAUTION: Monitor closely and consider dosage adjustments.";
            case "MEDIUM":
                return "MONITOR: Be aware of potential interaction and monitor patient response.";
            default:
                return "Review interaction and take appropriate precautions.";
        }
    }
    
    /**
     * Simplified check for same therapeutic class
     * @param med1 First medication name
     * @param med2 Second medication name
     * @return Boolean indicating if medications are in same therapeutic class
     */
    private Boolean areSameTherapeuticClass(String med1, String med2) {
        // TODO: Implement comprehensive therapeutic class checking
        // - Use drug classification databases
        // - Check ATC codes
        // - Consider mechanism of action
        
        // Simplified examples for common drug classes
        String[] statins = {"atorvastatin", "simvastatin", "rosuvastatin", "pravastatin"};
        String[] betaBlockers = {"metoprolol", "atenolol", "propranolol", "carvedilol"};
        String[] aceInhibitors = {"lisinopril", "enalapril", "captopril", "ramipril"};
        
        return isInSameClass(med1, med2, statins) ||
               isInSameClass(med1, med2, betaBlockers) ||
               isInSameClass(med1, med2, aceInhibitors);
    }
    
    /**
     * Helper method to check if two medications are in the same drug class
     * @param med1 First medication
     * @param med2 Second medication
     * @param drugClass Array of drugs in the same class
     * @return Boolean indicating if both medications are in the same class
     */
    private Boolean isInSameClass(String med1, String med2, String[] drugClass) {
        boolean med1InClass = false;
        boolean med2InClass = false;
        
        for (String drug : drugClass) {
            if (med1.contains(drug)) med1InClass = true;
            if (med2.contains(drug)) med2InClass = true;
        }
        
        return med1InClass && med2InClass;
    }
}