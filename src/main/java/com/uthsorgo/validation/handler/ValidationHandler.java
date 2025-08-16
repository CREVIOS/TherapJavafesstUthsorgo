package com.uthsorgo.validation.handler;

import com.uthsorgo.validation.MedicationValidationRequest;

/**
 * Handler Interface for Medication Safety Validation Chain of Responsibility Pattern
 * Defines the contract for handling medication validation requests
 */
public interface ValidationHandler {
    
    /**
     * Sets next handler in validation chain for method chaining
     * Returns handler for fluent interface building
     * @param handler Next handler in the validation chain
     * @return ValidationHandler for method chaining
     */
    ValidationHandler setNext(ValidationHandler handler);
    
    /**
     * Main validation processing method
     * Calls canValidate() → validate() → forwards to next handler
     * Flow Control: Stops chain if critical safety issue found
     * @param request MedicationValidationRequest to validate
     * @return Processed MedicationValidationRequest with validation results
     */
    MedicationValidationRequest validate(MedicationValidationRequest request);
}