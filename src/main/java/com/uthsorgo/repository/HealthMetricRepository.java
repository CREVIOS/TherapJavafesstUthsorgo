package com.uthsorgo.repository;

import com.uthsorgo.entity.HealthMetric;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

@Repository
public interface HealthMetricRepository extends JpaRepository<HealthMetric, UUID> {

    List<HealthMetric> findByPatientIdOrderByTimestampDesc(UUID patientId);

    @Query("SELECT h FROM HealthMetric h WHERE h.patient.id = :patientId AND h.timestamp >= :since ORDER BY h.timestamp DESC")
    List<HealthMetric> findRecentByPatient(@Param("patientId") UUID patientId, @Param("since") Instant since);
}


