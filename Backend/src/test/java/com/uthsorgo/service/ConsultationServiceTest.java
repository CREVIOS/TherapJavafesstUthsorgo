package com.uthsorgo.service;

import com.uthsorgo.entity.Appointment;
import com.uthsorgo.entity.ConsultationRecord;
import com.uthsorgo.repository.ConsultationRecordRepository;
import com.uthsorgo.user.PatientUser;
import com.uthsorgo.user.ProviderUser;
import com.uthsorgo.user.enums.UserRole;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ConsultationServiceTest {

    @Mock
    private ConsultationRecordRepository consultationRepository;

    private ConsultationService consultationService;

    @BeforeEach
    void setUp() {
        consultationService = new ConsultationService(consultationRepository);
    }

    @Test
    void createFromAppointmentPopulatesCoreRelationships() {
        PatientUser patient = PatientUser.builder()
                .id(UUID.randomUUID())
                .email("patient@example.com")
                .name("Test Patient")
                .role(UserRole.PATIENT)
                .build();

        ProviderUser provider = ProviderUser.builder()
                .id(UUID.randomUUID())
                .email("provider@example.com")
                .name("Dr. Who")
                .role(UserRole.PROVIDER)
                .specialization("Cardiology")
                .licenseNumber("LIC-001")
                .build();

        Appointment appointment = Appointment.builder()
                .id(UUID.randomUUID())
                .patient(patient)
                .provider(provider)
                .appointmentDate(LocalDate.now())
                .startTime(LocalTime.NOON)
                .build();

        ArgumentCaptor<ConsultationRecord> captor = ArgumentCaptor.forClass(ConsultationRecord.class);
        when(consultationRepository.save(any(ConsultationRecord.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        ConsultationRecord saved = consultationService.createFromAppointment(appointment);

        verify(consultationRepository).save(captor.capture());
        ConsultationRecord persisted = captor.getValue();

        assertThat(persisted.getPatient()).isEqualTo(patient);
        assertThat(persisted.getProvider()).isEqualTo(provider);
        assertThat(persisted.getAppointment()).isEqualTo(appointment);
        assertThat(saved).isEqualTo(persisted);
    }

    @Test
    void hasRecentConsultationReturnsTrueWhenMatchingProviderFound() {
        PatientUser patient = PatientUser.builder()
                .id(UUID.randomUUID())
                .email("patient@example.com")
                .name("Test Patient")
                .role(UserRole.PATIENT)
                .build();

        ProviderUser provider = ProviderUser.builder()
                .id(UUID.randomUUID())
                .email("provider@example.com")
                .name("Dr. Who")
                .role(UserRole.PROVIDER)
                .specialization("Cardiology")
                .licenseNumber("LIC-001")
                .build();

        ConsultationRecord recentConsultation = ConsultationRecord.builder()
                .id(UUID.randomUUID())
                .patient(patient)
                .provider(provider)
                .createdAt(Instant.now())
                .build();

        when(consultationRepository.findPatientConsultationsSince(eq(patient), any(Instant.class)))
                .thenReturn(List.of(recentConsultation));

        boolean hasRecent = consultationService.hasRecentConsultation(patient, provider, 6);

        assertThat(hasRecent).isTrue();
        verify(consultationRepository).findPatientConsultationsSince(eq(patient), any(Instant.class));
    }

    @Test
    void hasRecentConsultationReturnsFalseWhenProviderDoesNotMatch() {
        PatientUser patient = PatientUser.builder()
                .id(UUID.randomUUID())
                .email("patient@example.com")
                .name("Test Patient")
                .role(UserRole.PATIENT)
                .build();

        ProviderUser requestedProvider = ProviderUser.builder()
                .id(UUID.randomUUID())
                .email("provider@example.com")
                .name("Dr. Requested")
                .role(UserRole.PROVIDER)
                .specialization("Neurology")
                .licenseNumber("LIC-REQ")
                .build();

        ProviderUser otherProvider = ProviderUser.builder()
                .id(UUID.randomUUID())
                .email("other@example.com")
                .name("Dr. Other")
                .role(UserRole.PROVIDER)
                .specialization("Dermatology")
                .licenseNumber("LIC-OTHER")
                .build();

        ConsultationRecord recentConsultation = ConsultationRecord.builder()
                .id(UUID.randomUUID())
                .patient(patient)
                .provider(otherProvider)
                .createdAt(Instant.now())
                .build();

        when(consultationRepository.findPatientConsultationsSince(eq(patient), any(Instant.class)))
                .thenReturn(List.of(recentConsultation));

        boolean hasRecent = consultationService.hasRecentConsultation(patient, requestedProvider, 12);

        assertThat(hasRecent).isFalse();
        verify(consultationRepository).findPatientConsultationsSince(eq(patient), any(Instant.class));
    }
}
