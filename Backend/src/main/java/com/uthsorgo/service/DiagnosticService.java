package com.uthsorgo.service;

import com.uthsorgo.entity.DiagnosticAssessment;
import com.uthsorgo.repository.DiagnosticAssessmentRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Transactional
public class DiagnosticService {

    private final DiagnosticAssessmentRepository diagnosticAssessmentRepository;

    public Optional<DiagnosticAssessment> findById(UUID id) {
        return diagnosticAssessmentRepository.findById(id);
    }

    public List<DiagnosticAssessment> getPatientDiagnostics(UUID patientId) {
        return diagnosticAssessmentRepository.findByPatientIdOrderByAssessmentDateDesc(patientId);
    }

    public List<DiagnosticAssessment> getRecentReviewedByProvider(UUID providerId, int limit) {
        return diagnosticAssessmentRepository.findByProviderReviewed(providerId, PageRequest.of(0, limit));
    }

    @Transactional(readOnly = true)
    public long countDiagnosticsLastWeek() {
        Instant since = Instant.now().minus(7, ChronoUnit.DAYS);
        return diagnosticAssessmentRepository.countSince(since);
    }
}


