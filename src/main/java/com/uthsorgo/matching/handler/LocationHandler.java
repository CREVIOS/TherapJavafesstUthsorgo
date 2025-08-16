package com.uthsorgo.matching.handler;

import com.uthsorgo.matching.MatchingRequest;
import com.uthsorgo.matching.models.Provider;
import java.util.Arrays;
import java.util.List;

/**
 * Concrete Handler for Location-based Provider Matching
 * Finds providers within acceptable distance
 * Logic: Calculates distance, considers transportation, prioritizes nearby providers
 * Bangladesh Context: Accounts for traffic, monsoon conditions, accessibility
 */
public class LocationHandler extends BaseMatchingHandler {
    
    // TODO: Use this constant when implementing actual distance calculation
    private static final double MAX_DISTANCE_KM = 50.0; // Maximum distance in kilometers
    
    /**
     * Determines if handler should process this request
     * Processes requests that specify patient location
     * @param request MatchingRequest to evaluate
     * @return Boolean indicating if handler can process request
     */
    @Override
    protected Boolean canHandle(MatchingRequest request) {
        // Can handle requests that specify patient location
        return request != null && 
               request.getLocation() != null && 
               !request.getLocation().trim().isEmpty();
    }
    
    /**
     * Handler-specific processing logic for location-based matching
     * Finds providers within acceptable distance and travel conditions
     * @param request MatchingRequest to process
     * @return Processed MatchingRequest with location-filtered providers
     */
    @Override
    protected MatchingRequest doHandle(MatchingRequest request) {
        // TODO: Implement location-based provider matching logic
        // - Calculate distance between patient and providers
        // - Consider transportation options in Bangladesh
        // - Account for traffic conditions and monsoon impact
        // - Prioritize providers by proximity and accessibility
        
        String patientLocation = request.getLocation();
        
        // Get all providers from previous handlers or find nearby providers
        List<Provider> nearbyProviders = findNearbyProviders(patientLocation);
        
        // Filter existing matched providers by location
        filterByLocation(request, patientLocation);
        
        // Add nearby providers if not already matched
        for (Provider provider : nearbyProviders) {
            if (!request.getMatchedProviders().contains(provider) && 
                isWithinAcceptableDistance(patientLocation, provider.getLocation())) {
                request.addMatchedProvider(provider);
            }
        }
        
        // Sort providers by distance (closest first)
        sortProvidersByDistance(request, patientLocation);
        
        return request;
    }
    
    /**
     * Finds providers near the specified location
     * @param location Patient location
     * @return List of providers in the area
     */
    private List<Provider> findNearbyProviders(String location) {
        // TODO: Implement location-based provider search
        // - Query provider database by location/area
        // - Use geolocation services for distance calculation
        // - Consider provider service radius
        // - Account for telemedicine providers (location-independent)
        
        // Mock providers based on major Bangladesh cities
        if (location.toLowerCase().contains("dhaka")) {
            return Arrays.asList(
                new Provider("DHK001", "Dhaka Medical College", "General Medicine", 
                           "Dhaka", true, "dmc@hospital.com", 4.5),
                new Provider("DHK002", "Square Hospital", "Multi-specialty", 
                           "Dhaka", true, "square@hospital.com", 4.7),
                new Provider("DHK003", "United Hospital", "Multi-specialty", 
                           "Dhaka", true, "united@hospital.com", 4.6)
            );
        } else if (location.toLowerCase().contains("chittagong")) {
            return Arrays.asList(
                new Provider("CTG001", "Chittagong Medical College", "General Medicine", 
                           "Chittagong", true, "cmc@hospital.com", 4.4),
                new Provider("CTG002", "Imperial Hospital", "Multi-specialty", 
                           "Chittagong", true, "imperial@hospital.com", 4.5)
            );
        } else if (location.toLowerCase().contains("sylhet")) {
            return Arrays.asList(
                new Provider("SYL001", "Sylhet MAG Osmani Medical College", "General Medicine", 
                           "Sylhet", true, "sommc@hospital.com", 4.3)
            );
        } else {
            // Default providers or telemedicine options
            return Arrays.asList(
                new Provider("TEL001", "Telemedicine Provider", "General Consultation", 
                           "Online", true, "telemedicine@platform.com", 4.2)
            );
        }
    }
    
    /**
     * Filters existing matched providers by location proximity
     * @param request MatchingRequest to filter
     * @param patientLocation Patient location for distance calculation
     */
    private void filterByLocation(MatchingRequest request, String patientLocation) {
        // TODO: Implement location filtering for existing providers
        // - Calculate distance for each matched provider
        // - Remove providers beyond acceptable distance
        // - Consider traffic and accessibility factors
        
        request.getMatchedProviders().removeIf(provider -> 
            !isWithinAcceptableDistance(patientLocation, provider.getLocation())
        );
    }
    
    /**
     * Checks if provider is within acceptable distance from patient
     * @param patientLocation Patient location
     * @param providerLocation Provider location
     * @return Boolean indicating if within acceptable distance
     */
    private Boolean isWithinAcceptableDistance(String patientLocation, String providerLocation) {
        // TODO: Implement accurate distance calculation
        // - Use geolocation APIs for precise distance calculation
        // - Consider road conditions and traffic in Bangladesh
        // - Account for monsoon season accessibility
        // - Factor in transportation options (rickshaw, bus, car)
        
        if (providerLocation.equalsIgnoreCase("Online")) {
            return true; // Telemedicine is always accessible
        }
        
        // Simple location matching for now
        // In real implementation, would use geolocation services
        String patientCity = extractCity(patientLocation);
        String providerCity = extractCity(providerLocation);
        
        // Same city is always acceptable
        if (patientCity.equalsIgnoreCase(providerCity)) {
            return true;
        }
        
        // Major cities are interconnected
        List<String> majorCities = Arrays.asList("dhaka", "chittagong", "sylhet", "rajshahi", "khulna");
        return majorCities.contains(patientCity.toLowerCase()) && 
               majorCities.contains(providerCity.toLowerCase());
    }
    
    /**
     * Sorts providers by distance from patient location
     * @param request MatchingRequest with providers to sort
     * @param patientLocation Patient location for distance calculation
     */
    private void sortProvidersByDistance(MatchingRequest request, String patientLocation) {
        // TODO: Implement distance-based sorting
        // - Calculate actual distance for each provider
        // - Sort by proximity (nearest first)
        // - Consider transportation time, not just distance
        // - Factor in provider ratings as secondary criteria
        
        // Simple sorting for now - online providers first, then same city
        request.getMatchedProviders().sort((p1, p2) -> {
            if (p1.getLocation().equalsIgnoreCase("Online")) return -1;
            if (p2.getLocation().equalsIgnoreCase("Online")) return 1;
            
            String patientCity = extractCity(patientLocation);
            boolean p1SameCity = extractCity(p1.getLocation()).equalsIgnoreCase(patientCity);
            boolean p2SameCity = extractCity(p2.getLocation()).equalsIgnoreCase(patientCity);
            
            if (p1SameCity && !p2SameCity) return -1;
            if (!p1SameCity && p2SameCity) return 1;
            
            // Secondary sort by rating
            return Double.compare(p2.getRating(), p1.getRating());
        });
    }
    
    /**
     * Extracts city name from location string
     * @param location Full location string
     * @return City name
     */
    private String extractCity(String location) {
        if (location == null) return "";
        
        // Simple city extraction - in real implementation would use geocoding
        String[] parts = location.split(",");
        return parts[0].trim();
    }
}