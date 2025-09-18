package com.uthsorgo.service;

import com.uthsorgo.entity.PatientMedication;
import com.uthsorgo.repository.PatientMedicationRepository;
import com.uthsorgo.user.PatientUser;
import com.uthsorgo.user.ProviderUser;
import com.uthsorgo.user.enums.UserRole;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class MedicationServiceTest {

    @Mock
    private PatientMedicationRepository medicationRepository;

    private MedicationService medicationService;

    private PatientUser testPatient;
    private ProviderUser testProvider;
    private PatientMedication testMedication;

    @BeforeEach
    void setUp() {
        medicationService = new MedicationService(medicationRepository);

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

        testMedication = PatientMedication.builder()
                .id(UUID.randomUUID())
                .patient(testPatient)
                .prescribedBy(testProvider)
                .medicationName("Aspirin")
                .dosage("100mg")
                .frequency("Daily")
                .startDate(LocalDate.now())
                .endDate(LocalDate.now().plusDays(30))
                .isActive(true)
                .instructions("Take with food")
                .build();
    }

    @Test
    void createMedication_shouldSaveAndReturnMedication() {
        when(medicationRepository.save(testMedication)).thenReturn(testMedication);

        PatientMedication result = medicationService.createMedication(testMedication);

        assertThat(result).isEqualTo(testMedication);
        verify(medicationRepository).save(testMedication);
    }

    @Test
    void findById_withValidId_shouldReturnMedication() {
        UUID medicationId = UUID.randomUUID();
        when(medicationRepository.findById(medicationId)).thenReturn(Optional.of(testMedication));

        Optional<PatientMedication> result = medicationService.findById(medicationId);

        assertThat(result).isPresent().contains(testMedication);
        verify(medicationRepository).findById(medicationId);
    }

    @Test
    void findById_withInvalidId_shouldReturnEmpty() {
        UUID medicationId = UUID.randomUUID();
        when(medicationRepository.findById(medicationId)).thenReturn(Optional.empty());

        Optional<PatientMedication> result = medicationService.findById(medicationId);

        assertThat(result).isEmpty();
        verify(medicationRepository).findById(medicationId);
    }

    @Test
    void getActiveMedications_shouldReturnActiveMedicationsForPatient() {
        List<PatientMedication> activeMedications = List.of(testMedication);
        when(medicationRepository.findByPatientAndIsActiveTrue(testPatient))
                .thenReturn(activeMedications);

        List<PatientMedication> result = medicationService.getActiveMedications(testPatient);

        assertThat(result).isEqualTo(activeMedications);
        verify(medicationRepository).findByPatientAndIsActiveTrue(testPatient);
    }

    @Test
    void getCurrentlyActiveMedications_shouldReturnCurrentlyActiveMedications() {
        UUID patientId = UUID.randomUUID();
        List<PatientMedication> currentMedications = List.of(testMedication);
        when(medicationRepository.findCurrentlyActiveMedications(patientId))
                .thenReturn(currentMedications);

        List<PatientMedication> result = medicationService.getCurrentlyActiveMedications(patientId);

        assertThat(result).isEqualTo(currentMedications);
        verify(medicationRepository).findCurrentlyActiveMedications(patientId);
    }

    @Test
    void getActiveMedicationsOnDate_shouldReturnMedicationsActiveOnSpecificDate() {
        LocalDate date = LocalDate.now();
        List<PatientMedication> medicationsOnDate = List.of(testMedication);
        when(medicationRepository.findActiveOnDate(testPatient, date))
                .thenReturn(medicationsOnDate);

        List<PatientMedication> result = medicationService.getActiveMedicationsOnDate(testPatient, date);

        assertThat(result).isEqualTo(medicationsOnDate);
        verify(medicationRepository).findActiveOnDate(testPatient, date);
    }

    @Test
    void getMedicationsPrescribedBy_shouldReturnMedicationsByProvider() {
        List<PatientMedication> prescribedMedications = List.of(testMedication);
        when(medicationRepository.findByPrescribedBy(testProvider))
                .thenReturn(prescribedMedications);

        List<PatientMedication> result = medicationService.getMedicationsPrescribedBy(testProvider);

        assertThat(result).isEqualTo(prescribedMedications);
        verify(medicationRepository).findByPrescribedBy(testProvider);
    }

    @Test
    void updateMedication_shouldSaveAndReturnUpdatedMedication() {
        testMedication.setDosage("200mg");
        when(medicationRepository.save(testMedication)).thenReturn(testMedication);

        PatientMedication result = medicationService.updateMedication(testMedication);

        assertThat(result).isEqualTo(testMedication);
        assertThat(result.getDosage()).isEqualTo("200mg");
        verify(medicationRepository).save(testMedication);
    }

    @Test
    void discontinueMedication_whenMedicationExists_shouldCallDiscontinueAndSave() {
        UUID medicationId = UUID.randomUUID();
        PatientMedication medication = spy(testMedication);
        when(medicationRepository.findById(medicationId)).thenReturn(Optional.of(medication));
        when(medicationRepository.save(any(PatientMedication.class))).thenReturn(medication);

        medicationService.discontinueMedication(medicationId);

        verify(medication).discontinue();
        verify(medicationRepository).save(medication);
    }

    @Test
    void discontinueMedication_whenMedicationDoesNotExist_shouldDoNothing() {
        UUID medicationId = UUID.randomUUID();
        when(medicationRepository.findById(medicationId)).thenReturn(Optional.empty());

        medicationService.discontinueMedication(medicationId);

        verify(medicationRepository, never()).save(any());
    }

    @Test
    void deleteMedication_shouldCallRepositoryDeleteById() {
        UUID medicationId = UUID.randomUUID();

        medicationService.deleteMedication(medicationId);

        verify(medicationRepository).deleteById(medicationId);
    }

    @Test
    void isMedicationCurrentlyActive_whenMedicationExistsAndActive_shouldReturnTrue() {
        UUID medicationId = UUID.randomUUID();
        PatientMedication activeMedication = spy(testMedication);
        when(medicationRepository.findById(medicationId)).thenReturn(Optional.of(activeMedication));
        when(activeMedication.isCurrentlyActive()).thenReturn(true);

        boolean result = medicationService.isMedicationCurrentlyActive(medicationId);

        assertThat(result).isTrue();
        verify(activeMedication).isCurrentlyActive();
    }

    @Test
    void isMedicationCurrentlyActive_whenMedicationExistsButInactive_shouldReturnFalse() {
        UUID medicationId = UUID.randomUUID();
        PatientMedication inactiveMedication = spy(testMedication);
        when(medicationRepository.findById(medicationId)).thenReturn(Optional.of(inactiveMedication));
        when(inactiveMedication.isCurrentlyActive()).thenReturn(false);

        boolean result = medicationService.isMedicationCurrentlyActive(medicationId);

        assertThat(result).isFalse();
        verify(inactiveMedication).isCurrentlyActive();
    }

    @Test
    void isMedicationCurrentlyActive_whenMedicationDoesNotExist_shouldReturnFalse() {
        UUID medicationId = UUID.randomUUID();
        when(medicationRepository.findById(medicationId)).thenReturn(Optional.empty());

        boolean result = medicationService.isMedicationCurrentlyActive(medicationId);

        assertThat(result).isFalse();
    }
}