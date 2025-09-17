package com.uthsorgo.service;

import com.uthsorgo.entity.HealthPlan;
import com.uthsorgo.repository.HealthPlanRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Transactional
public class HealthPlanService {

    private final HealthPlanRepository repository;

    public HealthPlan create(HealthPlan plan) {
        return repository.save(plan);
    }

    public Optional<HealthPlan> findById(UUID id) {
        return repository.findById(id);
    }

    public List<HealthPlan> listByPatient(UUID patientId) {
        return repository.findByPatient_IdOrderByCreatedAtDesc(patientId);
    }

    public List<HealthPlan> listActiveByPatient(UUID patientId) {
        return repository.findActiveByPatient(patientId);
    }

    public HealthPlan update(HealthPlan plan) {
        return repository.save(plan);
    }

    public void delete(UUID id) {
        repository.deleteById(id);
    }
}
