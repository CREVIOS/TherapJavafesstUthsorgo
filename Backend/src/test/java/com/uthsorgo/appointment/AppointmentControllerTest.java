package com.uthsorgo.appointment;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.uthsorgo.appointment.controller.AppointmentController;
import com.uthsorgo.appointment.dto.AppointmentRequest;
import com.uthsorgo.appointment.dto.AppointmentSlot;
import com.uthsorgo.appointment.dto.AppointmentWithPatientResponse;
import com.uthsorgo.appointment.dto.AvailableSlot;
import com.uthsorgo.appointment.mapper.AppointmentMapper;
import com.uthsorgo.entity.Appointment;
import com.uthsorgo.entity.enums.ConsultationType;
import com.uthsorgo.service.AppointmentService;
import com.uthsorgo.user.PatientUser;
import com.uthsorgo.user.ProviderUser;
import com.uthsorgo.user.repository.PatientUserRepository;
import com.uthsorgo.user.repository.ProviderUserRepository;
import org.junit.jupiter.api.Test;
import org.springframework.context.annotation.ComponentScan;
import org.springframework.context.annotation.FilterType;
import org.mockito.Mockito;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.http.MediaType;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.web.servlet.MockMvc;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.UUID;

import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.hasSize;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.ArgumentMatchers.eq;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;

@WebMvcTest(controllers = AppointmentController.class, excludeFilters = {
    @ComponentScan.Filter(type = FilterType.REGEX, pattern = "com.uthsorgo.security.*"),
    @ComponentScan.Filter(type = FilterType.ASSIGNABLE_TYPE, classes = {
        com.uthsorgo.config.SecurityConfig.class,
        com.uthsorgo.config.JpaAuditingConfig.class
    })
})
class AppointmentControllerTest {

        @Autowired
        private MockMvc mockMvc;

        @Autowired
        private ObjectMapper objectMapper;

        @MockBean
        private AppointmentService appointmentService;

        @MockBean
        private PatientUserRepository patientUserRepository;

        @MockBean
        private ProviderUserRepository providerUserRepository;

        @MockBean
        private AppointmentMapper appointmentMapper;

        @Test
        @WithMockUser(roles = { "PATIENT" })
        void createAppointment_shouldReturn201() throws Exception {
                UUID patientId = UUID.randomUUID();
                UUID providerId = UUID.randomUUID();
                LocalDate date = LocalDate.now().plusDays(1);
                LocalTime time = LocalTime.of(10, 0);

                PatientUser patient = new PatientUser();
                patient.setId(patientId);
                ProviderUser provider = new ProviderUser();
                provider.setId(providerId);

                Mockito.when(patientUserRepository.findById(eq(patientId))).thenReturn(java.util.Optional.of(patient));
                Mockito.when(providerUserRepository.findById(eq(providerId)))
                                .thenReturn(java.util.Optional.of(provider));

                Appointment saved = Appointment.builder()
                                .id(UUID.randomUUID())
                                .patient(patient)
                                .provider(provider)
                                .appointmentDate(date)
                                .startTime(time)
                                .consultationType(ConsultationType.VIDEO)
                                .durationMinutes(30)
                                .build();

                Mockito.when(appointmentService.createAppointment(any(Appointment.class))).thenReturn(saved);
                com.uthsorgo.appointment.dto.AppointmentResponse response = com.uthsorgo.appointment.dto.AppointmentResponse.builder()
                                .id(saved.getId())
                                .patientId(patientId)
                                .providerId(providerId)
                                .appointmentDate(saved.getAppointmentDate())
                                .startTime(saved.getStartTime())
                                .durationMinutes(saved.getDurationMinutes())
                                .consultationType(saved.getConsultationType())
                                .status(saved.getStatus())
                                .urgencyLevel(saved.getUrgencyLevel())
                                .notes(saved.getNotes())
                                .videoRoom(saved.getVideoRoom())
                                .build();
                Mockito.when(appointmentMapper.toResponse(any(Appointment.class))).thenReturn(response);

                AppointmentRequest req = new AppointmentRequest(
                                patientId,
                                providerId,
                                date,
                                time,
                                30,
                                ConsultationType.VIDEO,
                                null,
                                "Follow up",
                                null,
                                null);

                mockMvc.perform(post("/appointments")
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(objectMapper.writeValueAsString(req))
                                .with(csrf()))
                                .andExpect(status().isCreated())
                                .andExpect(jsonPath("$.patient_id").value(patientId.toString()))
                                .andExpect(jsonPath("$.provider_id").value(providerId.toString()))
                                .andExpect(jsonPath("$.duration_minutes").value(30));
        }

        @Test
        @WithMockUser
        void upcomingForPatient_shouldReturnList() throws Exception {
                UUID patientId = UUID.randomUUID();
                Appointment a1 = new Appointment();
                a1.setId(UUID.randomUUID());
                Appointment a2 = new Appointment();
                a2.setId(UUID.randomUUID());
                Mockito.when(appointmentService.getUpcomingPatientAppointments(eq(patientId)))
                                .thenReturn(List.of(a1, a2));
                Mockito.when(appointmentMapper.toResponse(any(Appointment.class))).thenReturn(
                                com.uthsorgo.appointment.dto.AppointmentResponse.builder().id(UUID.randomUUID())
                                                .build());

                mockMvc.perform(get("/appointments/patient/" + patientId + "/upcoming"))
                                .andExpect(status().isOk())
                                .andExpect(jsonPath("$", hasSize(2)));
        }

        @Test
        @WithMockUser
        void upcomingForProvider_shouldReturnList() throws Exception {
                UUID providerId = UUID.randomUUID();
                Appointment a1 = new Appointment();
                a1.setId(UUID.randomUUID());
                Mockito.when(appointmentService.getUpcomingProviderAppointments(eq(providerId)))
                                .thenReturn(List.of(a1));
                Mockito.when(appointmentMapper.toResponse(any(Appointment.class))).thenReturn(
                                com.uthsorgo.appointment.dto.AppointmentResponse.builder().id(UUID.randomUUID())
                                                .build());

                mockMvc.perform(get("/appointments/provider/" + providerId + "/upcoming"))
                                .andExpect(status().isOk())
                                .andExpect(jsonPath("$", hasSize(1)));
        }

        @Test
        @WithMockUser
        void allForProvider_shouldReturnListWithPatient() throws Exception {
                UUID providerId = UUID.randomUUID();
                Appointment a1 = new Appointment();
                a1.setId(UUID.randomUUID());
                Mockito.when(appointmentService.getAllProviderAppointments(eq(providerId))).thenReturn(List.of(a1));
                AppointmentWithPatientResponse responseWithPatient = AppointmentWithPatientResponse.builder()
                                .id(UUID.randomUUID())
                                .patientId(UUID.randomUUID())
                                .patientName("John Doe")
                                .providerId(providerId)
                                .appointmentDate(LocalDate.now())
                                .startTime(LocalTime.of(9, 0))
                                .durationMinutes(30)
                                .consultationType(ConsultationType.VIDEO)
                                .status(com.uthsorgo.entity.enums.AppointmentStatus.SCHEDULED)
                                .urgencyLevel(com.uthsorgo.entity.enums.UrgencyLevel.LOW)
                                .notes("Checkup")
                                .build();
                Mockito.when(appointmentMapper.toResponseWithPatient(any(Appointment.class))).thenReturn(responseWithPatient);

                mockMvc.perform(get("/appointments/provider/" + providerId + "/all"))
                                .andExpect(status().isOk())
                                .andExpect(jsonPath("$", hasSize(1)))
                                .andExpect(jsonPath("$[*].patient_name", hasItem("John Doe")));
        }

        @Test
        @WithMockUser(roles = { "PROVIDER" })
        void confirmAppointment_shouldReturn204() throws Exception {
                UUID id = UUID.randomUUID();
                Mockito.doNothing().when(appointmentService).confirmAppointment(eq(id));
                mockMvc.perform(post("/appointments/" + id + "/confirm")
                                .with(csrf()))
                                .andExpect(status().isNoContent());
        }

        @Test
        @WithMockUser(roles = { "PATIENT" })
        void cancelAppointment_shouldReturn204() throws Exception {
                UUID id = UUID.randomUUID();
                Mockito.doNothing().when(appointmentService).cancelAppointment(eq(id));
                mockMvc.perform(post("/appointments/" + id + "/cancel")
                                .with(csrf()))
                                .andExpect(status().isNoContent());
        }

        @Test
        @WithMockUser
        void getProviderAppointmentsByDate_shouldReturnList() throws Exception {
                UUID providerId = UUID.randomUUID();
                String date = LocalDate.now().toString();
                Appointment a1 = new Appointment();
                a1.setId(UUID.randomUUID());
                Mockito.when(appointmentService.getProviderAppointmentsByDate(eq(providerId), eq(date)))
                                .thenReturn(List.of(a1));
                Mockito.when(appointmentMapper.toResponse(any(Appointment.class))).thenReturn(
                                com.uthsorgo.appointment.dto.AppointmentResponse.builder().id(UUID.randomUUID())
                                                .build());

                mockMvc.perform(get("/appointments/provider/" + providerId + "/date/" + date))
                                .andExpect(status().isOk())
                                .andExpect(jsonPath("$", hasSize(1)));
        }

        @Test
        @WithMockUser
        void getAvailableTimeSlots_shouldReturnList() throws Exception {
                UUID providerId = UUID.randomUUID();
                String date = LocalDate.now().toString();
                Mockito.when(appointmentService.getAvailableTimeSlots(eq(providerId), eq(date)))
                                .thenReturn(List.of(
                                        AvailableSlot.builder()
                                                .startTime(LocalTime.of(9,0))
                                                .endTime(LocalTime.of(9,30))
                                                .durationMinutes(30)
                                                .build(),
                                        AvailableSlot.builder()
                                                .startTime(LocalTime.of(9,30))
                                                .endTime(LocalTime.of(10,0))
                                                .durationMinutes(30)
                                                .build()
                                ));

                mockMvc.perform(get("/appointments/provider/" + providerId + "/availability/" + date))
                                .andExpect(status().isOk())
                                .andExpect(jsonPath("$", hasSize(2)))
                                .andExpect(jsonPath("$[0].start_time").exists())
                                .andExpect(jsonPath("$[0].duration_minutes").value(30));
        }

        @Test
        @WithMockUser
        void getAppointmentSlots_shouldReturnOptimizedSlots() throws Exception {
                UUID providerId = UUID.randomUUID();
                String date = LocalDate.now().toString();
                Mockito.when(appointmentService.getAppointmentSlots(eq(providerId), any(LocalDate.class)))
                                .thenReturn(List.of(new AppointmentSlot(LocalTime.of(10, 0), 30)));

                mockMvc.perform(get("/appointments/provider/" + providerId + "/slots/" + date))
                                .andExpect(status().isOk())
                                .andExpect(jsonPath("$", hasSize(1)));
        }
}
