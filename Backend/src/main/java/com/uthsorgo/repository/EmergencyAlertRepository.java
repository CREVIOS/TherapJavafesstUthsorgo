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
    
    List<EmergencyAlert> findByPatientAndIsResolvedFalse(PatientUser patient);
    
    List<EmergencyAlert> findByPatientIdAndIsResolvedFalse(UUID patientId);
    
    List<EmergencyAlert> findByUrgencyLevelAndIsResolvedFalseOrderByCreatedAtDesc(UrgencyLevel urgencyLevel);
    
    @Query("SELECT a FROM EmergencyAlert a WHERE a.isResolved = false " +
           "AND a.urgencyLevel IN ('CRITICAL', 'HIGH') " +
           "ORDER BY a.urgencyLevel DESC, a.createdAt DESC")
    List<EmergencyAlert> findActiveHighPriorityAlerts();
    
    @Query("SELECT a FROM EmergencyAlert a WHERE a.isResolved = false " +
           "AND a.createdAt >= :since " +
           "ORDER BY a.urgencyLevel DESC, a.createdAt DESC")
    List<EmergencyAlert> findActiveAlertsSince(@Param("since") Instant since);
}