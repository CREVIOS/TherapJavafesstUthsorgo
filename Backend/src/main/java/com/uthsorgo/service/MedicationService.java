package com.uthsorgo.service;

import com.uthsorgo.entity.PatientMedication;
import com.uthsorgo.repository.PatientMedicationRepository;
import com.uthsorgo.user.PatientUser;
import com.uthsorgo.user.ProviderUser;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Transactional
public class MedicationService {

    private final PatientMedicationRepository medicationRepository;

    public PatientMedication createMedication(PatientMedication medication) {
        return medicationRepository.save(medication);
    }

    public Optional<PatientMedication> findById(UUID id) {
        return medicationRepository.findById(id);
    }

    public List<PatientMedication> getActiveMedications(PatientUser patient) {
        return medicationRepository.findByPatientAndIsActiveTrue(patient);
    }

    public List<PatientMedication> getCurrentlyActiveMedications(UUID patientId) {
        return medicationRepository.findCurrentlyActiveMedications(patientId);
    }

    public List<PatientMedication> getActiveMedicationsOnDate(PatientUser patient, LocalDate date) {
        return medicationRepository.findActiveOnDate(patient, date);
    }

    public List<PatientMedication> getMedicationsPrescribedBy(ProviderUser provider) {
        return medicationRepository.findByPrescribedBy(provider);
    }

    public PatientMedication updateMedication(PatientMedication medication) {
        return medicationRepository.save(medication);
    }

    public void discontinueMedication(UUID medicationId) {
        Optional<PatientMedication> medication = medicationRepository.findById(medicationId);
        medication.ifPresent(med -> {
            med.discontinue();
            medicationRepository.save(med);
        });
    }

    public void deleteMedication(UUID medicationId) {
        medicationRepository.deleteById(medicationId);
    }

    @Transactional(readOnly = true)
    public boolean isMedicationCurrentlyActive(UUID medicationId) {
        Optional<PatientMedication> medication = medicationRepository.findById(medicationId);
        return medication.map(PatientMedication::isCurrentlyActive).orElse(false);
    }
}