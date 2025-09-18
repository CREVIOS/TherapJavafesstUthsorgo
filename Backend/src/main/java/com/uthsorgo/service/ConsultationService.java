package com.uthsorgo.service;

import com.uthsorgo.entity.Appointment;
import com.uthsorgo.entity.ConsultationRecord;
import com.uthsorgo.repository.ConsultationRecordRepository;
import com.uthsorgo.user.PatientUser;
import com.uthsorgo.user.ProviderUser;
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
public class ConsultationService {

    private final ConsultationRecordRepository consultationRepository;

    public ConsultationRecord createConsultation(ConsultationRecord consultation) {
        // Try regular save; if enum casting fails, fallback to native insert with
        // explicit cast
        try {
            return consultationRepository.save(consultation);
        } catch (Exception e) {
            if (e.getMessage() != null && e.getMessage().contains("consultation_type")) {
                // Perform native insert with explicit enum casting
                java.util.UUID id = consultation.getId() != null ? consultation.getId() : java.util.UUID.randomUUID();
                consultation.setId(id);
                java.time.LocalDateTime created = consultation.getCreatedAt() != null
                        ? consultation.getCreatedAt().atZone(java.time.ZoneId.systemDefault()).toLocalDateTime()
                        : java.time.LocalDateTime.now();
                consultationRepository.insertConsultationWithCast(
                        id,
                        consultation.getPatient().getId(),
                        consultation.getProvider().getId(),
                        consultation.getAppointment() != null ? consultation.getAppointment().getId() : null,
                        created,
                        consultation.getFollowUpRequired() != null ? consultation.getFollowUpRequired()
                                : Boolean.FALSE);
                // return the entity via findById to populate relations if available
                return consultationRepository.findById(id).orElse(consultation);
            }
            throw e;
        }
    }

    public Optional<ConsultationRecord> findById(UUID id) {
        return consultationRepository.findById(id);
    }

    public List<ConsultationRecord> getPatientConsultations(PatientUser patient) {
        return consultationRepository.findByPatientOrderByCreatedAtDesc(patient);
    }

    public List<ConsultationRecord> getProviderConsultations(ProviderUser provider) {
        return consultationRepository.findByProviderOrderByCreatedAtDesc(provider);
    }

    public List<ConsultationRecord> getPatientConsultations(UUID patientId) {
        return consultationRepository.findByPatientIdOrderByCreatedAtDesc(patientId);
    }

    public List<ConsultationRecord> getProviderConsultations(UUID providerId) {
        return consultationRepository.findByProviderIdOrderByCreatedAtDesc(providerId);
    }

    public List<ConsultationRecord> getRecentPatientConsultations(PatientUser patient, int days) {
        Instant since = Instant.now().minus(days, ChronoUnit.DAYS);
        return consultationRepository.findPatientConsultationsSince(patient, since);
    }

    public List<ConsultationRecord> getRecentProviderConsultations(ProviderUser provider, int days) {
        Instant since = Instant.now().minus(days, ChronoUnit.DAYS);
        return consultationRepository.findProviderConsultationsSince(provider, since);
    }

    // Removed: getConsultationsByType

    public Optional<ConsultationRecord> getConsultationByAppointment(UUID appointmentId) {
        List<ConsultationRecord> consultations = consultationRepository.findByAppointmentId(appointmentId);
        return consultations.isEmpty() ? Optional.empty() : Optional.of(consultations.get(0));
    }

    public ConsultationRecord updateConsultation(ConsultationRecord consultation) {
        return consultationRepository.save(consultation);
    }

    public ConsultationRecord createFromAppointment(Appointment appointment) {
        ConsultationRecord consultation = ConsultationRecord.builder()
                .patient(appointment.getPatient())
                .provider(appointment.getProvider())
                .appointment(appointment)
                .build();

        return createConsultation(consultation);
    }

    public ConsultationRecord createEmergencyConsultation(PatientUser patient, ProviderUser provider,
            String chiefComplaint) {
        ConsultationRecord consultation = ConsultationRecord.builder()
                .patient(patient)
                .provider(provider)
                .chiefComplaint(chiefComplaint)
                .build();

        return createConsultation(consultation);
    }

    public ConsultationRecord createTelemedicineConsultation(PatientUser patient, ProviderUser provider,
            Appointment appointment) {
        ConsultationRecord consultation = ConsultationRecord.builder()
                .patient(patient)
                .provider(provider)
                .appointment(appointment)
                .build();

        return createConsultation(consultation);
    }

    public void deleteConsultation(UUID consultationId) {
        consultationRepository.deleteById(consultationId);
    }

    @Transactional(readOnly = true)
    public long countPatientConsultations(UUID patientId) {
        return consultationRepository.findByPatientIdOrderByCreatedAtDesc(patientId).size();
    }

    @Transactional(readOnly = true)
    public long countProviderConsultations(UUID providerId) {
        return consultationRepository.findByProviderIdOrderByCreatedAtDesc(providerId).size();
    }

    @Transactional(readOnly = true)
    public boolean hasRecentConsultation(PatientUser patient, ProviderUser provider, int hours) {
        Instant since = Instant.now().minus(hours, ChronoUnit.HOURS);
        List<ConsultationRecord> recentConsultations = consultationRepository
                .findPatientConsultationsSince(patient, since);

        return recentConsultations.stream()
                .anyMatch(consultation -> consultation.getProvider().equals(provider));
    }
}