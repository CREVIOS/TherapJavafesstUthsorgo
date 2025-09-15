package com.uthsorgo.repository;

import com.uthsorgo.entity.ConsultationRecord;
import com.uthsorgo.entity.enums.ConsultationType;
import com.uthsorgo.user.PatientUser;
import com.uthsorgo.user.ProviderUser;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

@Repository
public interface ConsultationRecordRepository extends JpaRepository<ConsultationRecord, UUID> {
    
    List<ConsultationRecord> findByPatientOrderByCreatedAtDesc(PatientUser patient);
    
    List<ConsultationRecord> findByProviderOrderByCreatedAtDesc(ProviderUser provider);
    
    List<ConsultationRecord> findByPatientIdOrderByCreatedAtDesc(UUID patientId);
    
    List<ConsultationRecord> findByProviderIdOrderByCreatedAtDesc(UUID providerId);
    
    List<ConsultationRecord> findByConsultationType(ConsultationType consultationType);
    
    @Query("SELECT c FROM ConsultationRecord c WHERE c.patient = :patient " +
           "AND c.createdAt >= :since " +
           "ORDER BY c.createdAt DESC")
    List<ConsultationRecord> findPatientConsultationsSince(@Param("patient") PatientUser patient,
                                                          @Param("since") Instant since);
    
    @Query("SELECT c FROM ConsultationRecord c WHERE c.provider = :provider " +
           "AND c.createdAt >= :since " +
           "ORDER BY c.createdAt DESC")
    List<ConsultationRecord> findProviderConsultationsSince(@Param("provider") ProviderUser provider,
                                                           @Param("since") Instant since);
    
    List<ConsultationRecord> findByAppointmentId(UUID appointmentId);
}