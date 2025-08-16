package com.uthsorgo.matching.handler;

import com.uthsorgo.matching.MatchingRequest;
import com.uthsorgo.matching.models.Provider;
import java.util.Arrays;
import java.util.List;

/**
 * Concrete Handler for Specialty-based Provider Matching
 * Matches providers by required medical specialty
 * Logic: Filters providers by specialization, sub-specialties, experience level
 * Integration: Uses provider database for specialty matching
 */
public class SpecialtyHandler extends BaseMatchingHandler {
    
    /**
     * Determines if handler should process this request
     * Only processes requests that specify a required specialty
     * @param request MatchingRequest to evaluate
     * @return Boolean indicating if handler can process request
     */
    @Override
    protected Boolean canHandle(MatchingRequest request) {
        // Can handle requests that specify a required specialty
        return request != null && 
               request.getSpecialtyNeeded() != null && 
               !request.getSpecialtyNeeded().trim().isEmpty();
    }
    
    /**
     * Handler-specific processing logic for specialty-based matching
     * Filters providers by specialization and experience
     * @param request MatchingRequest to process
     * @return Processed MatchingRequest with specialty-matched providers
     */
    @Override
    protected MatchingRequest doHandle(MatchingRequest request) {
        // TODO: Implement specialty-based provider matching logic
        // - Search provider database by specialty
        // - Consider sub-specialties and certifications
        // - Filter by experience level and patient reviews
        // - Match specialty with patient's medical condition
        
        String requiredSpecialty = request.getSpecialtyNeeded().toLowerCase();
        
        // Find providers matching the required specialty
        List<Provider> specialtyProviders = findProvidersBySpecialty(requiredSpecialty);
        
        // Add matched providers to request
        for (Provider provider : specialtyProviders) {
            if (isSpecialtyMatch(provider, requiredSpecialty)) {
                request.addMatchedProvider(provider);
            }
        }
        
        return request;
    }
    
    /**
     * Finds providers by specialty from database
     * @param specialty Required medical specialty
     * @return List of providers with matching specialty
     */
    private List<Provider> findProvidersBySpecialty(String specialty) {
        // TODO: Implement database query for specialty-based provider search
        // - Query provider database by specialty field
        // - Include providers with related sub-specialties
        // - Consider board certifications and experience
        // - Filter by active/available status
        
        // Mock specialty providers for different specialties
        if (specialty.contains("cardio")) {
            return Arrays.asList(
                new Provider("CARD001", "Dr. Heart Specialist", "Cardiology", 
                           "Dhaka", true, "cardio@hospital.com", 4.7),
                new Provider("CARD002", "Dr. Cardiac Surgeon", "Cardiac Surgery", 
                           "Dhaka", true, "cardiac@hospital.com", 4.8)
            );
        } else if (specialty.contains("diabetes") || specialty.contains("endocrin")) {
            return Arrays.asList(
                new Provider("ENDO001", "Dr. Diabetes Expert", "Endocrinology", 
                           "Dhaka", true, "endo@hospital.com", 4.6),
                new Provider("ENDO002", "Dr. Hormone Specialist", "Endocrinology", 
                           "Chittagong", true, "hormone@hospital.com", 4.5)
            );
        } else {
            return Arrays.asList(
                new Provider("GEN001", "Dr. General Practitioner", "General Medicine", 
                           "Dhaka", true, "general@hospital.com", 4.4)
            );
        }
    }
    
    /**
     * Checks if provider's specialty matches required specialty
     * @param provider Provider to check
     * @param requiredSpecialty Required specialty
     * @return Boolean indicating specialty match
     */
    private Boolean isSpecialtyMatch(Provider provider, String requiredSpecialty) {
        // TODO: Implement sophisticated specialty matching logic
        // - Exact specialty match
        // - Related specialty matching (e.g., cardiology for heart conditions)
        // - Sub-specialty matching
        // - General practitioners for routine care
        
        if (provider.getSpecialty() == null) {
            return false;
        }
        
        String providerSpecialty = provider.getSpecialty().toLowerCase();
        
        // Direct specialty match
        if (providerSpecialty.contains(requiredSpecialty)) {
            return true;
        }
        
        // Related specialty matching
        if (requiredSpecialty.contains("heart") && providerSpecialty.contains("cardio")) {
            return true;
        }
        
        if (requiredSpecialty.contains("sugar") && providerSpecialty.contains("endocrin")) {
            return true;
        }
        
        // General practitioners can handle routine cases
        if (providerSpecialty.contains("general") && !requiredSpecialty.contains("specialist")) {
            return true;
        }
        
        return false;
    }
}