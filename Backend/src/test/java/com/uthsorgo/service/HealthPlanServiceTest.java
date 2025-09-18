package com.uthsorgo.service;

import com.uthsorgo.entity.HealthPlan;
import com.uthsorgo.repository.HealthPlanRepository;
import com.uthsorgo.user.PatientUser;
import com.uthsorgo.user.ProviderUser;
import com.uthsorgo.user.enums.UserRole;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class HealthPlanServiceTest {

    @Mock
    private HealthPlanRepository repository;

    private HealthPlanService healthPlanService;

    private HealthPlan testHealthPlan;
    private PatientUser testPatient;
    private ProviderUser testProvider;

    @BeforeEach
    void setUp() {
        healthPlanService = new HealthPlanService(repository);

        testPatient = PatientUser.builder()
                .id(UUID.randomUUID())
                .email("patient@test.com")
                .name("Test Patient")
                .role(UserRole.PATIENT)
                .build();

        testProvider = ProviderUser.builder()
                .id(UUID.randomUUID())
                .email("provider@test.com")
                .name("Dr. Test")
                .role(UserRole.PROVIDER)
                .specialization("General Medicine")
                .licenseNumber("LIC-123")
                .build();

        testHealthPlan = HealthPlan.builder()
                .id(UUID.randomUUID())
                .patient(testPatient)
                .createdBy(testProvider)
                .planType("Treatment Plan")
                .title("Recovery Plan")
                .description("Post-surgery recovery plan")
                .goals("Full recovery within 6 weeks")
                .instructions("Rest and physiotherapy")
                .startDate(LocalDate.now())
                .endDate(LocalDate.now().plusWeeks(6))
                .isActive(true)
                .createdAt(Instant.now())
                .build();
    }

    @Test
    void create_shouldSaveAndReturnHealthPlan() {
        when(repository.save(testHealthPlan)).thenReturn(testHealthPlan);

        HealthPlan result = healthPlanService.create(testHealthPlan);

        assertThat(result).isEqualTo(testHealthPlan);
        verify(repository).save(testHealthPlan);
    }

    @Test
    void findById_withValidId_shouldReturnHealthPlan() {
        UUID planId = UUID.randomUUID();
        when(repository.findById(planId)).thenReturn(Optional.of(testHealthPlan));

        Optional<HealthPlan> result = healthPlanService.findById(planId);

        assertThat(result).isPresent().contains(testHealthPlan);
        verify(repository).findById(planId);
    }

    @Test
    void findById_withInvalidId_shouldReturnEmpty() {
        UUID planId = UUID.randomUUID();
        when(repository.findById(planId)).thenReturn(Optional.empty());

        Optional<HealthPlan> result = healthPlanService.findById(planId);

        assertThat(result).isEmpty();
        verify(repository).findById(planId);
    }

    @Test
    void listByPatient_shouldReturnHealthPlansOrderedByCreatedAt() {
        UUID patientId = UUID.randomUUID();
        List<HealthPlan> healthPlans = List.of(testHealthPlan);
        when(repository.findByPatient_IdOrderByCreatedAtDesc(patientId))
                .thenReturn(healthPlans);

        List<HealthPlan> result = healthPlanService.listByPatient(patientId);

        assertThat(result).isEqualTo(healthPlans);
        verify(repository).findByPatient_IdOrderByCreatedAtDesc(patientId);
    }

    @Test
    void listActiveByPatient_shouldReturnActiveHealthPlans() {
        UUID patientId = UUID.randomUUID();
        List<HealthPlan> activeHealthPlans = List.of(testHealthPlan);
        when(repository.findActiveByPatient(patientId))
                .thenReturn(activeHealthPlans);

        List<HealthPlan> result = healthPlanService.listActiveByPatient(patientId);

        assertThat(result).isEqualTo(activeHealthPlans);
        verify(repository).findActiveByPatient(patientId);
    }

    @Test
    void update_shouldSaveAndReturnUpdatedHealthPlan() {
        testHealthPlan.setTitle("Updated Recovery Plan");
        when(repository.save(testHealthPlan)).thenReturn(testHealthPlan);

        HealthPlan result = healthPlanService.update(testHealthPlan);

        assertThat(result).isEqualTo(testHealthPlan);
        assertThat(result.getTitle()).isEqualTo("Updated Recovery Plan");
        verify(repository).save(testHealthPlan);
    }

    @Test
    void delete_shouldCallRepositoryDeleteById() {
        UUID planId = UUID.randomUUID();

        healthPlanService.delete(planId);

        verify(repository).deleteById(planId);
    }
}