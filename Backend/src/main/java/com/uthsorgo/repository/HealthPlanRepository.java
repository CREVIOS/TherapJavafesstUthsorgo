package com.uthsorgo.repository;

import com.uthsorgo.entity.HealthPlan;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface HealthPlanRepository extends JpaRepository<HealthPlan, UUID> {

    // Spring Data derived query for relation id must use property path 'patient_Id'
    List<HealthPlan> findByPatient_IdOrderByCreatedAtDesc(UUID patientId);

    @Query("SELECT h FROM HealthPlan h WHERE h.patient.id = :patientId AND h.isActive = true ORDER BY h.createdAt DESC")
    List<HealthPlan> findActiveByPatient(@Param("patientId") UUID patientId);
}
