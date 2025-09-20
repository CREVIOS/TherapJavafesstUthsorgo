package com.uthsorgo.repository;

import com.uthsorgo.entity.PatientMedication;
import com.uthsorgo.user.PatientUser;
import com.uthsorgo.user.ProviderUser;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

@Repository
public interface PatientMedicationRepository extends JpaRepository<PatientMedication, UUID> {
    
    List<PatientMedication> findByPatientAndIsActiveTrue(PatientUser patient);
    
    List<PatientMedication> findByPatientIdAndIsActiveTrue(UUID patientId);
    
    List<PatientMedication> findByPatientId(UUID patientId);
    
    List<PatientMedication> findByPrescribedBy(ProviderUser provider);
    
    @Query("SELECT m FROM PatientMedication m WHERE m.patient = :patient AND m.isActive = true " +
           "AND (m.startDate IS NULL OR m.startDate <= :date) " +
           "AND (m.endDate IS NULL OR m.endDate >= :date)")
    List<PatientMedication> findActiveOnDate(@Param("patient") PatientUser patient, @Param("date") LocalDate date);
    
    @Query("SELECT m FROM PatientMedication m WHERE m.patient.id = :patientId AND m.isActive = true " +
           "AND (m.startDate IS NULL OR m.startDate <= CURRENT_DATE) " +
           "AND (m.endDate IS NULL OR m.endDate >= CURRENT_DATE)")
    List<PatientMedication> findCurrentlyActiveMedications(@Param("patientId") UUID patientId);

    @Query("SELECT COUNT(m) FROM PatientMedication m WHERE m.isActive = true")
    Long countAllActive();
}