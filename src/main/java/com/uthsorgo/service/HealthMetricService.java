package com.uthsorgo.service;

import com.uthsorgo.entity.HealthMetric;
import com.uthsorgo.repository.HealthMetricRepository;
import lombok.RequiredArgsConstructor;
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
public class HealthMetricService {

    private final HealthMetricRepository healthMetricRepository;

    public Optional<HealthMetric> findById(UUID id) {
        return healthMetricRepository.findById(id);
    }

    public List<HealthMetric> getPatientMetrics(UUID patientId) {
        return healthMetricRepository.findByPatientIdOrderByTimestampDesc(patientId);
    }

    public List<HealthMetric> getRecentPatientMetrics(UUID patientId, int hours) {
        Instant since = Instant.now().minus(hours, ChronoUnit.HOURS);
        return healthMetricRepository.findRecentByPatient(patientId, since);
    }
}


