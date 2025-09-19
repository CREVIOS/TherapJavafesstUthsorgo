package com.uthsorgo.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.uthsorgo.entity.ConsultationRecord;
import com.uthsorgo.entity.PatientMedication;
import com.uthsorgo.repository.ConsultationRecordRepository;
import com.uthsorgo.service.MedicationService;
import com.uthsorgo.user.PatientUser;
import com.uthsorgo.user.ProviderUser;
import com.uthsorgo.user.enums.UserRole;
import com.uthsorgo.user.repository.PatientUserRepository;
import com.uthsorgo.user.repository.ProviderUserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.context.annotation.ComponentScan;
import org.springframework.context.annotation.FilterType;
import org.springframework.http.MediaType;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.beans.factory.annotation.Autowired;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.hamcrest.Matchers.hasSize;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest(controllers = MedicationController.class, excludeFilters = {
    @ComponentScan.Filter(type = FilterType.REGEX, pattern = "com.uthsorgo.security.*"),
    @ComponentScan.Filter(type = FilterType.ASSIGNABLE_TYPE, classes = {
        com.uthsorgo.config.SecurityConfig.class,
        com.uthsorgo.config.JpaAuditingConfig.class
    })
})
class MedicationControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @MockBean
    private MedicationService medicationService;

    @MockBean
    private PatientUserRepository patientUserRepository;

    @MockBean
    private ProviderUserRepository providerUserRepository;

    @MockBean
    private ConsultationRecordRepository consultationRecordRepository;

    private PatientUser testPatient;
    private ProviderUser testProvider;
    private PatientMedication testMedication;
    private ConsultationRecord testConsultation;

    @BeforeEach
    void setUp() {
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

        testConsultation = ConsultationRecord.builder()
                .id(UUID.randomUUID())
                .patient(testPatient)
                .provider(testProvider)
                .build();

        testMedication = PatientMedication.builder()
                .id(UUID.randomUUID())
                .patient(testPatient)
                .prescribedBy(testProvider)
                .consultation(testConsultation)
                .medicationName("Aspirin")
                .dosage("100mg")
                .frequency("Daily")
                .startDate(LocalDate.now())
                .endDate(LocalDate.now().plusDays(30))
                .isActive(true)
                .notes("Take with food")
                .morningTime(LocalTime.of(8, 0))
                .afternoonTime(LocalTime.of(14, 0))
                .nightTime(LocalTime.of(20, 0))
                .frequencyPerDay(3)
                .reminderEnabled(true)
                .build();
    }

    @Test
    @WithMockUser
    void listAll_shouldReturnActiveMedications() throws Exception {
        UUID patientId = testPatient.getId();
        when(patientUserRepository.findById(patientId)).thenReturn(Optional.of(testPatient));
        when(medicationService.getActiveMedications(testPatient))
                .thenReturn(List.of(testMedication));

        mockMvc.perform(get("/patients/{patientId}/medications", patientId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].medication_name").value("Aspirin"))
                .andExpect(jsonPath("$[0].dosage").value("100mg"))
                .andExpect(jsonPath("$[0].frequency").value("Daily"))
                .andExpect(jsonPath("$[0].is_active").value(true));

        verify(medicationService).getActiveMedications(testPatient);
    }

    @Test
    @WithMockUser
    void listAll_whenPatientNotFound_shouldReturn400() throws Exception {
        UUID patientId = UUID.randomUUID();
        when(patientUserRepository.findById(patientId)).thenReturn(Optional.empty());

        mockMvc.perform(get("/patients/{patientId}/medications", patientId))
                .andExpect(status().isBadRequest());
    }

    @Test
    @WithMockUser
    void listActive_shouldReturnCurrentlyActiveMedications() throws Exception {
        UUID patientId = testPatient.getId();
        when(medicationService.getCurrentlyActiveMedications(patientId))
                .thenReturn(List.of(testMedication));

        mockMvc.perform(get("/patients/{patientId}/medications/active", patientId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].medication_name").value("Aspirin"));

        verify(medicationService).getCurrentlyActiveMedications(patientId);
    }

    @Test
    @WithMockUser
    void create_shouldCreateMedicationSuccessfully() throws Exception {
        UUID patientId = testPatient.getId();
        MedicationController.MedicationRequest request = new MedicationController.MedicationRequest(
                "Aspirin",
                "100mg",
                "Daily",
                testProvider.getId(),
                testConsultation.getId(),
                LocalDate.now(),
                LocalDate.now().plusDays(30),
                "Take with food",
                LocalTime.of(8, 0),
                LocalTime.of(14, 0),
                LocalTime.of(20, 0),
                3,
                true
        );

        when(patientUserRepository.findById(patientId)).thenReturn(Optional.of(testPatient));
        when(providerUserRepository.findById(testProvider.getId())).thenReturn(Optional.of(testProvider));
        when(consultationRecordRepository.findById(testConsultation.getId()))
                .thenReturn(Optional.of(testConsultation));
        when(medicationService.createMedication(any(PatientMedication.class)))
                .thenReturn(testMedication);

        mockMvc.perform(post("/patients/{patientId}/medications", patientId)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(request))
                .with(csrf()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.medication_name").value("Aspirin"))
                .andExpect(jsonPath("$.dosage").value("100mg"))
                .andExpect(jsonPath("$.frequency_per_day").value(3));

        verify(medicationService).createMedication(any(PatientMedication.class));
    }

    @Test
    @WithMockUser
    void create_whenPatientNotFound_shouldReturn400() throws Exception {
        UUID patientId = UUID.randomUUID();
        MedicationController.MedicationRequest request = new MedicationController.MedicationRequest(
                "Aspirin", "100mg", "Daily", testProvider.getId(), null,
                LocalDate.now(), LocalDate.now().plusDays(30), "Take with food",
                null, null, null, 1, true
        );

        when(patientUserRepository.findById(patientId)).thenReturn(Optional.empty());

        mockMvc.perform(post("/patients/{patientId}/medications", patientId)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(request))
                .with(csrf()))
                .andExpect(status().isBadRequest());
    }

    @Test
    @WithMockUser
    void create_whenProviderNotFound_shouldReturn400() throws Exception {
        UUID patientId = testPatient.getId();
        UUID invalidProviderId = UUID.randomUUID();
        MedicationController.MedicationRequest request = new MedicationController.MedicationRequest(
                "Aspirin", "100mg", "Daily", invalidProviderId, null,
                LocalDate.now(), LocalDate.now().plusDays(30), "Take with food",
                null, null, null, 1, true
        );

        when(patientUserRepository.findById(patientId)).thenReturn(Optional.of(testPatient));
        when(providerUserRepository.findById(invalidProviderId)).thenReturn(Optional.empty());

        mockMvc.perform(post("/patients/{patientId}/medications", patientId)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(request))
                .with(csrf()))
                .andExpect(status().isBadRequest());
    }

    @Test
    @WithMockUser
    void create_whenPrescribedByIsNull_shouldReturn400() throws Exception {
        UUID patientId = testPatient.getId();
        MedicationController.MedicationRequest request = new MedicationController.MedicationRequest(
                "Aspirin", "100mg", "Daily", null, null,
                LocalDate.now(), LocalDate.now().plusDays(30), "Take with food",
                null, null, null, 1, true
        );

        when(patientUserRepository.findById(patientId)).thenReturn(Optional.of(testPatient));

        mockMvc.perform(post("/patients/{patientId}/medications", patientId)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(request))
                .with(csrf()))
                .andExpect(status().isBadRequest());
    }

    @Test
    @WithMockUser
    void update_shouldUpdateMedicationSuccessfully() throws Exception {
        UUID patientId = testPatient.getId();
        UUID medicationId = testMedication.getId();
        MedicationController.MedicationUpdateRequest request = new MedicationController.MedicationUpdateRequest(
                "Updated Aspirin",
                "200mg",
                "Twice daily",
                LocalDate.now(),
                LocalDate.now().plusDays(60),
                true,
                "Updated notes",
                LocalTime.of(9, 0),
                LocalTime.of(15, 0),
                LocalTime.of(21, 0),
                2,
                false
        );

        when(medicationService.findById(medicationId)).thenReturn(Optional.of(testMedication));
        when(medicationService.updateMedication(any(PatientMedication.class)))
                .thenReturn(testMedication);

        mockMvc.perform(put("/patients/{patientId}/medications/{medicationId}", patientId, medicationId)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(request))
                .with(csrf()))
                .andExpect(status().isOk());

        verify(medicationService).updateMedication(any(PatientMedication.class));
    }

    @Test
    @WithMockUser
    void update_whenMedicationNotFound_shouldReturn400() throws Exception {
        UUID patientId = testPatient.getId();
        UUID medicationId = UUID.randomUUID();
        MedicationController.MedicationUpdateRequest request = new MedicationController.MedicationUpdateRequest(
                "Updated Aspirin", "200mg", "Twice daily", null, null, null, null,
                null, null, null, null, null
        );

        when(medicationService.findById(medicationId)).thenReturn(Optional.empty());

        mockMvc.perform(put("/patients/{patientId}/medications/{medicationId}", patientId, medicationId)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(request))
                .with(csrf()))
                .andExpect(status().isBadRequest());
    }

    @Test
    @WithMockUser
    void discontinue_shouldDiscontinueMedicationSuccessfully() throws Exception {
        UUID patientId = testPatient.getId();
        UUID medicationId = testMedication.getId();

        doNothing().when(medicationService).discontinueMedication(medicationId);

        mockMvc.perform(post("/patients/{patientId}/medications/{medicationId}/discontinue", patientId, medicationId)
                .with(csrf()))
                .andExpect(status().isNoContent());

        verify(medicationService).discontinueMedication(medicationId);
    }

    @Test
    @WithMockUser
    void delete_shouldDeleteMedicationSuccessfully() throws Exception {
        UUID patientId = testPatient.getId();
        UUID medicationId = testMedication.getId();

        doNothing().when(medicationService).deleteMedication(medicationId);

        mockMvc.perform(delete("/patients/{patientId}/medications/{medicationId}", patientId, medicationId)
                .with(csrf()))
                .andExpect(status().isNoContent());

        verify(medicationService).deleteMedication(medicationId);
    }
}