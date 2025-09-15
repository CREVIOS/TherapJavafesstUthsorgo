package com.uthsorgo.user.repository;

import com.uthsorgo.user.PatientUser;
import com.uthsorgo.user.enums.BloodType;
import com.uthsorgo.user.enums.Gender;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

/**
 * Repository interface for PatientUser entity operations.
 * 
 * This repository provides patient-specific CRUD operations and queries,
 * including medical history searches, allergy checks, and demographic filters.
 * 
 * @author Uthsorgo Team
 */
@Repository
public interface PatientUserRepository extends JpaRepository<PatientUser, UUID> {

    /**
     * Find patient by email.
     */
    Optional<PatientUser> findByEmail(String email);

    /**
     * Find active patients.
     */
    List<PatientUser> findByIsActiveTrue();

    /**
     * Find active patients with pagination.
     */
    Page<PatientUser> findByIsActiveTrue(Pageable pageable);

    /**
     * Find patients by gender.
     */
    List<PatientUser> findByGenderAndIsActiveTrue(Gender gender);

    /**
     * Find patients by blood type.
     */
    List<PatientUser> findByBloodTypeAndIsActiveTrue(BloodType bloodType);

    /**
     * Find patients by age range (based on date of birth).
     */
    @Query("SELECT p FROM PatientUser p WHERE " +
            "p.dateOfBirth BETWEEN :startDate AND :endDate AND p.isActive = true")
    List<PatientUser> findByAgeRange(@Param("startDate") LocalDate startDate,
            @Param("endDate") LocalDate endDate);

    /**
     * Find patients born in a specific year.
     */
    @Query("SELECT p FROM PatientUser p WHERE YEAR(p.dateOfBirth) = :year AND p.isActive = true")
    List<PatientUser> findByBirthYear(@Param("year") int year);

    /**
     * Find patients with specific allergies.
     * Uses a native query for PostgreSQL to search within stored allergy list/text.
     * Supports both TEXT and TEXT[] storage forms by normalizing to text[] on the
     * fly.
     */
    @Query(value = "SELECT * FROM patient_users p " +
            "WHERE p.is_active = true AND " +
            "      :allergy = ANY( CASE WHEN pg_typeof(p.allergies)::text = 'text[]' " +
            "                        THEN p.allergies " +
            "                        ELSE string_to_array(p.allergies, ',') END )", nativeQuery = true)
    List<PatientUser> findByAllergy(@Param("allergy") String allergy);

    /**
     * Find patients with any allergies.
     */
    @Query("SELECT p FROM PatientUser p WHERE p.allergies IS NOT NULL AND SIZE(p.allergies) > 0 AND p.isActive = true")
    List<PatientUser> findPatientsWithAllergies();

    /**
     * Find patients without emergency contact.
     */
    @Query("SELECT p FROM PatientUser p WHERE " +
            "(p.emergencyContact IS NULL OR p.emergencyContact = '') AND p.isActive = true")
    List<PatientUser> findPatientsWithoutEmergencyContact();

    /**
     * Find patients with incomplete profiles.
     */
    @Query("SELECT p FROM PatientUser p WHERE " +
            "(p.dateOfBirth IS NULL OR p.gender IS NULL OR " +
            "p.emergencyContact IS NULL OR p.emergencyContact = '') AND p.isActive = true")
    List<PatientUser> findPatientsWithIncompleteProfiles();

    /**
     * Search patients by name or email.
     */
    @Query("SELECT p FROM PatientUser p WHERE " +
            "(LOWER(p.name) LIKE LOWER(CONCAT('%', :searchTerm, '%')) OR " +
            "LOWER(p.email) LIKE LOWER(CONCAT('%', :searchTerm, '%'))) " +
            "AND p.isActive = true")
    Page<PatientUser> searchPatients(@Param("searchTerm") String searchTerm, Pageable pageable);

    /**
     * Find patients by emergency contact using native query for JSONB search.
     */
    @Query(value = "SELECT * FROM patient_users pu JOIN users u ON pu.user_id = u.id WHERE " +
            "LOWER(pu.emergency_contact::text) LIKE LOWER(CONCAT('%', :emergencyContact, '%')) " +
            "AND u.is_active = true", nativeQuery = true)
    List<PatientUser> findByEmergencyContactContainingIgnoreCaseAndIsActiveTrue(@Param("emergencyContact") String emergencyContact);

    /**
     * Count patients by gender.
     */
    long countByGenderAndIsActiveTrue(Gender gender);

    /**
     * Count patients by blood type.
     */
    long countByBloodTypeAndIsActiveTrue(BloodType bloodType);

    /**
     * Find patients born after a specific date.
     */
    List<PatientUser> findByDateOfBirthAfterAndIsActiveTrue(LocalDate date);

    /**
     * Find patients born before a specific date.
     */
    List<PatientUser> findByDateOfBirthBeforeAndIsActiveTrue(LocalDate date);

    /**
     * Get patient demographics statistics.
     */
    @Query("SELECT p.gender, p.bloodType, COUNT(p) FROM PatientUser p " +
            "WHERE p.isActive = true GROUP BY p.gender, p.bloodType")
    List<Object[]> getPatientDemographics();

    /**
     * Find patients with allergies containing specific terms.
     */
    @Query(value = "SELECT * FROM patient_users pu JOIN users u ON pu.user_id = u.id WHERE " +
            "EXISTS (SELECT 1 FROM UNNEST(pu.allergies) AS allergy WHERE LOWER(allergy) LIKE LOWER(CONCAT('%', :term, '%'))) " +
            "AND u.is_active = true", nativeQuery = true)
    List<PatientUser> findByMedicalHistoryContaining(@Param("term") String term);

    /**
     * Find patients by name containing term (health profile search simplified).
     */
    @Query("SELECT p FROM PatientUser p WHERE " +
            "LOWER(p.name) LIKE LOWER(CONCAT('%', :term, '%')) AND p.isActive = true")
    List<PatientUser> findByHealthProfileContaining(@Param("term") String term);

    /**
     * Find patients by multiple blood types.
     */
    List<PatientUser> findByBloodTypeInAndIsActiveTrue(List<BloodType> bloodTypes);

    /**
     * Count total active patients.
     */
    long countByIsActiveTrue();

    /**
     * Find patients registered in the last N days.
     */
    @Query("SELECT p FROM PatientUser p WHERE p.createdAt >= :date AND p.isActive = true")
    List<PatientUser> findRecentlyRegisteredPatients(@Param("date") java.time.Instant date);

    /**
     * Find patients by age group.
     */
    @Query("SELECT p FROM PatientUser p WHERE " +
            "EXTRACT(YEAR FROM CURRENT_DATE) - EXTRACT(YEAR FROM p.dateOfBirth) BETWEEN :minAge AND :maxAge " +
            "AND p.isActive = true")
    List<PatientUser> findByAgeGroup(@Param("minAge") int minAge, @Param("maxAge") int maxAge);
}
