package com.uthsorgo.diagnostic.factory;

import com.uthsorgo.diagnostic.DiagnosticAssessment;
import com.uthsorgo.diagnostic.ImageAssessment;
import java.util.Map;
import java.util.UUID;

/**
 * Concrete Creator for Image Assessment in Factory Method Pattern
 * Creates ImageAssessment instances for image-based diagnostic input
 */
public class ImageFactory extends DiagnosticFactory {
    
    /**
     * Factory Method implementation for creating ImageAssessment
     * Handles type-specific input validation and object creation
     * @param patientId Patient identifier for the assessment
     * @param input Image input data (should be Map with imagePath and imageType)
     * @return ImageAssessment instance
     */
    @Override
    public DiagnosticAssessment createAssessment(String patientId, Object input) {
        // Validate input type
        if (!(input instanceof Map)) {
            throw new IllegalArgumentException("Image assessment requires Map input with imagePath and imageType");
        }
        
        @SuppressWarnings("unchecked")
        Map<String, String> imageData = (Map<String, String>) input;
        
        String imagePath = imageData.get("imagePath");
        String imageType = imageData.get("imageType");
        
        // Validate image-specific requirements
        if (!validateImageInput(imagePath, imageType)) {
            throw new IllegalArgumentException("Invalid image input for assessment");
        }
        
        // Generate unique assessment ID
        String assessmentId = UUID.randomUUID().toString();
        
        // Create and return ImageAssessment instance
        return new ImageAssessment(assessmentId, patientId, imagePath, imageType);
    }
    
    /**
     * Image-specific input validation
     * @param imagePath Path to the image file
     * @param imageType Type of the image (X-ray, MRI, etc.)
     * @return Boolean indicating validation success
     */
    private Boolean validateImageInput(String imagePath, String imageType) {
        // TODO: Implement image-specific validation logic
        // - Check file path validity and accessibility
        // - Validate image format (JPEG, PNG, DICOM, etc.)
        // - Check image quality and resolution
        // - Verify image type against supported medical imaging types
        // - Check file size constraints
        
        if (imagePath == null || imagePath.trim().isEmpty()) {
            return false;
        }
        
        if (imageType == null || imageType.trim().isEmpty()) {
            return false;
        }
        
        // Validate supported image types
        String[] supportedTypes = {"X-RAY", "MRI", "CT_SCAN", "ULTRASOUND", "PHOTOGRAPH"};
        boolean isValidType = false;
        for (String type : supportedTypes) {
            if (type.equalsIgnoreCase(imageType)) {
                isValidType = true;
                break;
            }
        }
        
        return isValidType;
    }
}