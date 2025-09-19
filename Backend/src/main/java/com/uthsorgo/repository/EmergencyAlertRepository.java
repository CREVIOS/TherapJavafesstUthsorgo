package com.uthsorgo.repository;

import com.uthsorgo.entity.EmergencyAlert;
import com.uthsorgo.entity.enums.UrgencyLevel;
import com.uthsorgo.user.PatientUser;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

@Repository
public interface EmergencyAlertRepository extends JpaRepository<EmergencyAlert, UUID> {

       @Query("SELECT a FROM EmergencyAlert a WHERE a.patient = :patient AND a.resolvedAt IS NULL")
       List<EmergencyAlert> findByPatientAndIsResolvedFalse(@Param("patient") PatientUser patient);

       @Query("SELECT a FROM EmergencyAlert a WHERE a.patient.id = :patientId AND a.resolvedAt IS NULL")
       List<EmergencyAlert> findByPatientIdAndIsResolvedFalse(@Param("patientId") UUID patientId);

       @Query("SELECT a FROM EmergencyAlert a WHERE a.urgencyLevel = :urgencyLevel AND a.resolvedAt IS NULL ORDER BY a.createdAt DESC")
       List<EmergencyAlert> findByUrgencyLevelAndIsResolvedFalseOrderByCreatedAtDesc(
                     @Param("urgencyLevel") UrgencyLevel urgencyLevel);

       @Query("SELECT a FROM EmergencyAlert a WHERE a.resolvedAt IS NULL " +
                     "AND a.urgencyLevel IN ('CRITICAL', 'HIGH') " +
                     "ORDER BY a.urgencyLevel DESC, a.createdAt DESC")
       List<EmergencyAlert> findActiveHighPriorityAlerts();

       @Query("SELECT a FROM EmergencyAlert a WHERE a.resolvedAt IS NULL " +
                     "AND a.createdAt >= :since " +
                     "ORDER BY a.urgencyLevel DESC, a.createdAt DESC")
       List<EmergencyAlert> findActiveAlertsSince(@Param("since") Instant since);

       // Some deployments may not have the boolean column; use resolvedAt IS NULL
       // instead of isResolved
       @Query("SELECT COUNT(a) FROM EmergencyAlert a WHERE a.urgencyLevel = com.uthsorgo.entity.enums.UrgencyLevel.CRITICAL AND a.resolvedAt IS NULL")
       long countActiveCriticalAlertsResolvedAtNull();

       // Prefer parameterized count to avoid enum literal typing issues on PostgreSQL
       long countByUrgencyLevelAndResolvedAtIsNull(UrgencyLevel urgencyLevel);

       /**
        * Count emergency alerts by resolved status.
        */
       long countByResolvedAtIsNull();

       /**
        * Count emergency alerts created between dates.
        */
       long countByCreatedAtBetween(Instant startDate, Instant endDate);

       /**
        * Count emergency alerts resolved between dates.
        */
       long countByResolvedAtBetween(Instant startDate, Instant endDate);
}