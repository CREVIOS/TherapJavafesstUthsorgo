package com.uthsorgo.user.repository;

import com.uthsorgo.entity.enums.UrgencyLevel;
import com.uthsorgo.user.ProviderUser;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

/**
 * Repository interface for ProviderUser entity operations.
 * 
 * This repository provides provider-specific CRUD operations and queries,
 * including specialization searches, location-based filtering, and availability
 * checks.
 * 
 * @author Uthsorgo Team
 */
@Repository
public interface ProviderUserRepository extends JpaRepository<ProviderUser, UUID> {

    /**
     * Find provider by email.
     */
    Optional<ProviderUser> findByEmail(String email);

    /**
     * Find provider by license number.
     */
    Optional<ProviderUser> findByLicenseNumber(String licenseNumber);

    /**
     * Check if license number exists.
     */
    boolean existsByLicenseNumber(String licenseNumber);

    /**
     * Find active providers.
     */
    List<ProviderUser> findByIsActiveTrue();

    /**
     * Find active providers with pagination.
     */
    Page<ProviderUser> findByIsActiveTrue(Pageable pageable);

    /**
     * Find providers by specialization.
     */
    List<ProviderUser> findBySpecializationIgnoreCaseAndIsActiveTrue(String specialization);

    /**
     * Find providers by specialization with pagination.
     */
    Page<ProviderUser> findBySpecializationIgnoreCaseAndIsActiveTrue(String specialization, Pageable pageable);

    /**
     * Find providers by location.
     */
    List<ProviderUser> findByLocationIgnoreCaseAndIsActiveTrue(String location);

    /**
     * Find providers in a specific location and specialization.
     */
    List<ProviderUser> findByLocationIgnoreCaseAndSpecializationIgnoreCaseAndIsActiveTrue(
            String location, String specialization);

    /**
     * Find providers with experience greater than specified years.
     */
    List<ProviderUser> findByExperienceYearsGreaterThanEqualAndIsActiveTrue(Integer experienceYears);

    /**
     * Find providers supporting specific urgency level.
     * Use native query against enum array column urgency_support.
     */
    @Query(value = "SELECT * FROM provider_users p WHERE p.is_active = true " +
            "AND (:urgencyLevel)::urgency_level = ANY(p.urgency_support)", nativeQuery = true)
    List<ProviderUser> findByUrgencyLevelSupport(@Param("urgencyLevel") String urgencyLevel);

    /**
     * Find providers supporting emergency cases (defined as supporting CRITICAL
     * level).
     */
    @Query(value = "SELECT * FROM provider_users p WHERE p.is_active = true " +
            "AND 'CRITICAL'::urgency_level = ANY(p.urgency_support)", nativeQuery = true)
    List<ProviderUser> findEmergencyProviders();

    /**
     * Search providers by name, specialization, or location.
     */
    @Query("SELECT p FROM ProviderUser p WHERE " +
            "(LOWER(p.name) LIKE LOWER(CONCAT('%', :searchTerm, '%')) OR " +
            "LOWER(p.specialization) LIKE LOWER(CONCAT('%', :searchTerm, '%')) OR " +
            "LOWER(p.location) LIKE LOWER(CONCAT('%', :searchTerm, '%'))) " +
            "AND p.isActive = true")
    Page<ProviderUser> searchProviders(@Param("searchTerm") String searchTerm, Pageable pageable);

    /**
     * Find providers with specific qualification.
     * Supports both TEXT and TEXT[] storage by normalizing at query time.
     */
    @Query(value = "SELECT * FROM provider_users p WHERE p.is_active = true AND " +
            "      :qualification = ANY( CASE WHEN pg_typeof(p.qualifications)::text = 'text[]' " +
            "                        THEN p.qualifications " +
            "                        ELSE string_to_array(p.qualifications, ',') END )", nativeQuery = true)
    List<ProviderUser> findByQualification(@Param("qualification") String qualification);

    /**
     * Find providers by multiple specializations.
     */
    List<ProviderUser> findBySpecializationInIgnoreCaseAndIsActiveTrue(List<String> specializations);

    /**
     * Find providers by multiple locations.
     */
    List<ProviderUser> findByLocationInIgnoreCaseAndIsActiveTrue(List<String> locations);

    /**
     * Count providers by specialization.
     */
    long countBySpecializationIgnoreCaseAndIsActiveTrue(String specialization);

    /**
     * Count providers by location.
     */
    long countByLocationIgnoreCaseAndIsActiveTrue(String location);

    /**
     * Find providers with capacity for more patients (native query against
     * appointments table).
     */
    @Query(value = "SELECT * FROM provider_users p WHERE p.is_active = true AND " +
            "       p.max_patients_per_day > (SELECT COUNT(*) FROM appointments a " +
            "                                 WHERE a.provider_id = p.user_id " +
            "                                   AND DATE(a.appointment_time) = CURRENT_DATE)", nativeQuery = true)
    List<ProviderUser> findProvidersWithCapacity();

    /**
     * Get provider statistics by specialization.
     */
    @Query("SELECT p.specialization, COUNT(p), AVG(p.experienceYears) " +
            "FROM ProviderUser p WHERE p.isActive = true GROUP BY p.specialization")
    List<Object[]> getProviderStatisticsBySpecialization();

    /**
     * Get provider statistics by location.
     */
    @Query("SELECT p.location, COUNT(p), AVG(p.experienceYears) " +
            "FROM ProviderUser p WHERE p.isActive = true GROUP BY p.location")
    List<Object[]> getProviderStatisticsByLocation();

    /**
     * Find top experienced providers by specialization.
     */
    @Query("SELECT p FROM ProviderUser p WHERE p.specialization = :specialization " +
            "AND p.isActive = true ORDER BY p.experienceYears DESC")
    List<ProviderUser> findTopExperiencedBySpecialization(@Param("specialization") String specialization,
            Pageable pageable);

    /**
     * Find providers with incomplete profiles.
     */
    @Query("SELECT p FROM ProviderUser p WHERE " +
            "(p.location IS NULL OR p.location = '' OR " +
            "p.experienceYears IS NULL OR p.experienceYears = 0) " +
            "AND p.isActive = true")
    List<ProviderUser> findProvidersWithIncompleteProfiles();

    /**
     * Find recently registered providers.
     */
    @Query("SELECT p FROM ProviderUser p WHERE p.createdAt >= :date AND p.isActive = true")
    List<ProviderUser> findRecentlyRegisteredProviders(@Param("date") java.time.Instant date);

    /**
     * Count total active providers.
     */
    long countByIsActiveTrue();

    /**
     * Find providers by location containing search term.
     */
    List<ProviderUser> findByLocationContainingIgnoreCaseAndIsActiveTrue(String locationTerm);

    /**
     * Find providers by specialization containing search term.
     */
    List<ProviderUser> findBySpecializationContainingIgnoreCaseAndIsActiveTrue(String specializationTerm);

    /**
     * Get distinct specializations (departments) across active providers.
     */
    @Query("SELECT DISTINCT p.specialization FROM ProviderUser p WHERE p.isActive = true AND p.specialization IS NOT NULL ORDER BY p.specialization ASC")
    List<String> findDistinctActiveSpecializations();
}
