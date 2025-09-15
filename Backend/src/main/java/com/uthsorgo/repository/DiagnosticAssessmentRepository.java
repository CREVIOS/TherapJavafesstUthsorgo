package com.uthsorgo.repository;

import com.uthsorgo.entity.DiagnosticAssessment;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

@Repository
public interface DiagnosticAssessmentRepository extends JpaRepository<DiagnosticAssessment, UUID> {

    List<DiagnosticAssessment> findByPatientIdOrderByAssessmentDateDesc(UUID patientId);

    @Query("SELECT d FROM DiagnosticAssessment d WHERE d.reviewedBy.id = :providerId ORDER BY d.assessmentDate DESC")
    List<DiagnosticAssessment> findByProviderReviewed(@Param("providerId") UUID providerId, Pageable pageable);

    @Query("SELECT COUNT(d) FROM DiagnosticAssessment d WHERE d.assessmentDate >= :since")
    Long countSince(@Param("since") Instant since);
}


