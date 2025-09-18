package com.uthsorgo.service;

import com.uthsorgo.appointment.dto.AppointmentSlot;
import com.uthsorgo.appointment.dto.AvailableSlot;
import com.uthsorgo.entity.*;
import com.uthsorgo.entity.enums.AppointmentStatus;
import com.uthsorgo.entity.enums.ConsultationType;
import com.uthsorgo.entity.enums.UrgencyLevel;
import com.uthsorgo.repository.AppointmentRepository;
import com.uthsorgo.repository.ProviderUnavailableRepository;
import com.uthsorgo.repository.ProviderWeeklyScheduleRepository;
import com.uthsorgo.user.PatientUser;
import com.uthsorgo.user.ProviderUser;
import com.uthsorgo.user.enums.UserRole;
import com.uthsorgo.user.repository.ProviderUserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.*;
import java.util.*;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AppointmentServiceTest {

    @Mock
    private AppointmentRepository appointmentRepository;

    @Mock
    private ProviderWeeklyScheduleRepository scheduleRepository;

    @Mock
    private ProviderUnavailableRepository unavailableRepository;

    @Mock
    private ProviderUserRepository providerUserRepository;

    private AppointmentService appointmentService;

    private PatientUser testPatient;
    private ProviderUser testProvider;
    private Appointment testAppointment;

    @BeforeEach
    void setUp() {
        appointmentService = new AppointmentService(
                appointmentRepository,
                scheduleRepository,
                unavailableRepository,
                providerUserRepository
        );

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

        testAppointment = Appointment.builder()
                .id(UUID.randomUUID())
                .patient(testPatient)
                .provider(testProvider)
                .appointmentDate(LocalDate.now().plusDays(1))
                .startTime(LocalTime.of(10, 0))
                .durationMinutes(30)
                .consultationType(ConsultationType.VIDEO)
                .status(AppointmentStatus.SCHEDULED)
                .urgencyLevel(UrgencyLevel.LOW)
                .notes("Test appointment")
                .createdAt(Instant.now())
                .build();
    }

    @Test
    void createAppointment_whenProviderAvailable_shouldCreateSuccessfully() {
        when(scheduleRepository.findByProviderAndDayOfWeekAndIsActiveTrue(any(), anyInt()))
                .thenReturn(List.of(createTestSchedule()));
        when(unavailableRepository.findProviderUnavailabilityDuring(any(), any(), any(), any()))
                .thenReturn(Collections.emptyList());
        when(appointmentRepository.findProviderBookedSlots(any(), any()))
                .thenReturn(Collections.emptyList());
        when(appointmentRepository.save(any(Appointment.class)))
                .thenReturn(testAppointment);

        Appointment result = appointmentService.createAppointment(testAppointment);

        assertThat(result).isEqualTo(testAppointment);
        verify(appointmentRepository).save(testAppointment);
    }

    @Test
    void createAppointment_whenProviderNotAvailable_shouldThrowException() {
        when(scheduleRepository.findByProviderAndDayOfWeekAndIsActiveTrue(any(), anyInt()))
                .thenReturn(Collections.emptyList());

        assertThatThrownBy(() -> appointmentService.createAppointment(testAppointment))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessage("Provider is not available at the requested time");
    }

    @Test
    void createAppointment_whenEnumCastingFails_shouldUseNativeQuery() {
        when(scheduleRepository.findByProviderAndDayOfWeekAndIsActiveTrue(any(), anyInt()))
                .thenReturn(List.of(createTestSchedule()));
        when(unavailableRepository.findProviderUnavailabilityDuring(any(), any(), any(), any()))
                .thenReturn(Collections.emptyList());
        when(appointmentRepository.findProviderBookedSlots(any(), any()))
                .thenReturn(Collections.emptyList());
        when(appointmentRepository.save(any(Appointment.class)))
                .thenThrow(new RuntimeException("consultation_type error"));
        when(appointmentRepository.findById(any()))
                .thenReturn(Optional.of(testAppointment));

        Appointment result = appointmentService.createAppointment(testAppointment);

        assertThat(result).isEqualTo(testAppointment);
        verify(appointmentRepository).insertAppointmentWithCast(
                any(), any(), any(), any(), any(), any(), any(), any(), any(), any(), any(), any());
    }

    @Test
    void findById_withNullId_shouldThrowException() {
        assertThatThrownBy(() -> appointmentService.findById(null))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessage("Appointment id must not be null");
    }

    @Test
    void findById_withValidId_shouldReturnAppointment() {
        UUID id = UUID.randomUUID();
        when(appointmentRepository.findById(id)).thenReturn(Optional.of(testAppointment));

        Optional<Appointment> result = appointmentService.findById(id);

        assertThat(result).isPresent().contains(testAppointment);
    }

    @Test
    void getPatientAppointments_shouldReturnScheduledAndConfirmedAppointments() {
        List<Appointment> appointments = List.of(testAppointment);
        when(appointmentRepository.findByPatientAndStatusIn(eq(testPatient), anyList()))
                .thenReturn(appointments);

        List<Appointment> result = appointmentService.getPatientAppointments(testPatient);

        assertThat(result).isEqualTo(appointments);
        verify(appointmentRepository).findByPatientAndStatusIn(
                testPatient,
                Arrays.asList(AppointmentStatus.SCHEDULED, AppointmentStatus.CONFIRMED)
        );
    }

    @Test
    void getProviderAppointments_shouldReturnScheduledAndConfirmedAppointments() {
        List<Appointment> appointments = List.of(testAppointment);
        when(appointmentRepository.findByProviderAndStatusIn(eq(testProvider), anyList()))
                .thenReturn(appointments);

        List<Appointment> result = appointmentService.getProviderAppointments(testProvider);

        assertThat(result).isEqualTo(appointments);
        verify(appointmentRepository).findByProviderAndStatusIn(
                testProvider,
                Arrays.asList(AppointmentStatus.SCHEDULED, AppointmentStatus.CONFIRMED)
        );
    }

    @Test
    void getUpcomingPatientAppointments_shouldReturnUpcomingAppointments() {
        UUID patientId = UUID.randomUUID();
        List<Appointment> appointments = List.of(testAppointment);
        when(appointmentRepository.findUpcomingAppointmentsByPatient(patientId))
                .thenReturn(appointments);

        List<Appointment> result = appointmentService.getUpcomingPatientAppointments(patientId);

        assertThat(result).isEqualTo(appointments);
    }

    @Test
    void getAllAppointmentsByPatient_shouldReturnAllAppointments() {
        UUID patientId = UUID.randomUUID();
        List<Appointment> appointments = List.of(testAppointment);
        when(appointmentRepository.findAllAppointmentsByPatient(patientId))
                .thenReturn(appointments);

        List<Appointment> result = appointmentService.getAllAppointmentsByPatient(patientId);

        assertThat(result).isEqualTo(appointments);
    }

    @Test
    void updateAppointment_shouldSaveAndReturnUpdatedAppointment() {
        when(appointmentRepository.save(testAppointment)).thenReturn(testAppointment);

        Appointment result = appointmentService.updateAppointment(testAppointment);

        assertThat(result).isEqualTo(testAppointment);
        verify(appointmentRepository).save(testAppointment);
    }

    @Test
    void cancelAppointment_whenAppointmentExists_shouldUpdateStatusToCancelled() {
        UUID appointmentId = UUID.randomUUID();
        when(appointmentRepository.findById(appointmentId)).thenReturn(Optional.of(testAppointment));
        when(appointmentRepository.save(any(Appointment.class))).thenReturn(testAppointment);

        appointmentService.cancelAppointment(appointmentId);

        ArgumentCaptor<Appointment> captor = ArgumentCaptor.forClass(Appointment.class);
        verify(appointmentRepository).save(captor.capture());
        assertThat(captor.getValue().getStatus()).isEqualTo(AppointmentStatus.CANCELLED);
    }

    @Test
    void cancelAppointment_whenAppointmentDoesNotExist_shouldDoNothing() {
        UUID appointmentId = UUID.randomUUID();
        when(appointmentRepository.findById(appointmentId)).thenReturn(Optional.empty());

        appointmentService.cancelAppointment(appointmentId);

        verify(appointmentRepository, never()).save(any());
    }

    @Test
    void confirmAppointment_whenAppointmentExists_shouldUpdateStatusToConfirmed() {
        UUID appointmentId = UUID.randomUUID();
        when(appointmentRepository.findById(appointmentId)).thenReturn(Optional.of(testAppointment));
        when(appointmentRepository.save(any(Appointment.class))).thenReturn(testAppointment);

        appointmentService.confirmAppointment(appointmentId);

        ArgumentCaptor<Appointment> captor = ArgumentCaptor.forClass(Appointment.class);
        verify(appointmentRepository).save(captor.capture());
        assertThat(captor.getValue().getStatus()).isEqualTo(AppointmentStatus.CONFIRMED);
    }

    @Test
    void isProviderAvailable_whenWithinScheduleAndNoConflicts_shouldReturnTrue() {
        LocalDateTime appointmentTime = LocalDateTime.of(LocalDate.now(), LocalTime.of(10, 0));

        when(scheduleRepository.findByProviderAndDayOfWeekAndIsActiveTrue(any(), anyInt()))
                .thenReturn(List.of(createTestSchedule()));
        when(unavailableRepository.findProviderUnavailabilityDuring(any(), any(), any(), any()))
                .thenReturn(Collections.emptyList());
        when(appointmentRepository.findProviderBookedSlots(any(), any()))
                .thenReturn(Collections.emptyList());

        boolean result = appointmentService.isProviderAvailable(testProvider, appointmentTime, 30);

        assertThat(result).isTrue();
    }

    @Test
    void isProviderAvailable_whenOutsideSchedule_shouldReturnFalse() {
        LocalDateTime appointmentTime = LocalDateTime.of(LocalDate.now(), LocalTime.of(10, 0));

        when(scheduleRepository.findByProviderAndDayOfWeekAndIsActiveTrue(any(), anyInt()))
                .thenReturn(Collections.emptyList());

        boolean result = appointmentService.isProviderAvailable(testProvider, appointmentTime, 30);

        assertThat(result).isFalse();
    }

    @Test
    void isProviderAvailable_whenProviderUnavailable_shouldReturnFalse() {
        LocalDateTime appointmentTime = LocalDateTime.of(LocalDate.now(), LocalTime.of(10, 0));

        when(scheduleRepository.findByProviderAndDayOfWeekAndIsActiveTrue(any(), anyInt()))
                .thenReturn(List.of(createTestSchedule()));
        when(unavailableRepository.findProviderUnavailabilityDuring(any(), any(), any(), any()))
                .thenReturn(List.of(new ProviderUnavailable()));

        boolean result = appointmentService.isProviderAvailable(testProvider, appointmentTime, 30);

        assertThat(result).isFalse();
    }

    @Test
    void isProviderAvailable_whenConflictingAppointment_shouldReturnFalse() {
        LocalDateTime appointmentTime = LocalDateTime.of(LocalDate.now(), LocalTime.of(10, 0));
        Appointment conflictingAppointment = Appointment.builder()
                .startTime(LocalTime.of(10, 15))
                .durationMinutes(30)
                .build();

        when(scheduleRepository.findByProviderAndDayOfWeekAndIsActiveTrue(any(), anyInt()))
                .thenReturn(List.of(createTestSchedule()));
        when(unavailableRepository.findProviderUnavailabilityDuring(any(), any(), any(), any()))
                .thenReturn(Collections.emptyList());
        when(appointmentRepository.findProviderBookedSlots(any(), any()))
                .thenReturn(List.of(conflictingAppointment));

        boolean result = appointmentService.isProviderAvailable(testProvider, appointmentTime, 30);

        assertThat(result).isFalse();
    }

    @Test
    void createWeeklySchedule_whenNoConflicts_shouldSaveSuccessfully() {
        ProviderWeeklySchedule schedule = createTestSchedule();
        when(scheduleRepository.findByProviderAndDayOfWeekAndIsActiveTrue(any(), anyInt()))
                .thenReturn(Collections.emptyList());
        when(scheduleRepository.save(schedule)).thenReturn(schedule);

        ProviderWeeklySchedule result = appointmentService.createWeeklySchedule(schedule);

        assertThat(result).isEqualTo(schedule);
        verify(scheduleRepository).save(schedule);
    }

    @Test
    void createWeeklySchedule_whenConflictExists_shouldThrowException() {
        ProviderWeeklySchedule schedule = createTestSchedule();
        ProviderWeeklySchedule conflictingSchedule = ProviderWeeklySchedule.builder()
                .startTime(LocalTime.of(9, 30))
                .endTime(LocalTime.of(11, 0))
                .build();

        when(scheduleRepository.findByProviderAndDayOfWeekAndIsActiveTrue(any(), anyInt()))
                .thenReturn(List.of(conflictingSchedule));

        assertThatThrownBy(() -> appointmentService.createWeeklySchedule(schedule))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessage("Schedule conflict: Another schedule already exists for this day and time range");
    }

    @Test
    void bulkUpdateWeeklySchedule_shouldDeleteOldAndCreateNewSchedules() {
        List<ProviderWeeklySchedule> newSchedules = List.of(createTestSchedule());
        when(scheduleRepository.saveAll(anyList())).thenReturn(newSchedules);

        List<ProviderWeeklySchedule> result = appointmentService.bulkUpdateWeeklySchedule(testProvider, newSchedules);

        assertThat(result).isEqualTo(newSchedules);
        verify(scheduleRepository).deleteAllByProviderId(testProvider.getId());
        verify(scheduleRepository).saveAll(newSchedules);
    }

    @Test
    void getProviderAppointmentsByDate_whenProviderNotFound_shouldThrowException() {
        UUID providerId = UUID.randomUUID();
        when(providerUserRepository.findById(providerId)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> appointmentService.getProviderAppointmentsByDate(providerId, "2023-12-01"))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessage("Provider not found");
    }

    @Test
    void getProviderAppointmentsByDate_whenProviderExists_shouldReturnAppointments() {
        UUID providerId = UUID.randomUUID();
        LocalDate targetDate = LocalDate.of(2023, 12, 1);
        List<Appointment> appointments = List.of(testAppointment);

        when(providerUserRepository.findById(providerId)).thenReturn(Optional.of(testProvider));
        when(appointmentRepository.findProviderBookedSlots(testProvider, targetDate))
                .thenReturn(appointments);

        List<Appointment> result = appointmentService.getProviderAppointmentsByDate(providerId, "2023-12-01");

        assertThat(result).isEqualTo(appointments);
    }

    @Test
    void getAvailableTimeSlots_whenProviderNotFound_shouldThrowException() {
        UUID providerId = UUID.randomUUID();
        when(providerUserRepository.findById(providerId)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> appointmentService.getAvailableTimeSlots(providerId, "2023-12-01"))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessage("Provider not found");
    }

    @Test
    void getAvailableTimeSlots_whenProviderExists_shouldReturnAvailableSlots() {
        UUID providerId = UUID.randomUUID();
        LocalDate targetDate = LocalDate.of(2023, 12, 1);
        Object[] rpcResult = {
                java.sql.Time.valueOf(LocalTime.of(10, 0)),
                java.sql.Time.valueOf(LocalTime.of(10, 30)),
                30
        };

        when(providerUserRepository.findById(providerId)).thenReturn(Optional.of(testProvider));
        when(appointmentRepository.getAvailableSlotsRPC(providerId, targetDate))
                .thenReturn(List.<Object[]>of(rpcResult));

        List<AvailableSlot> result = appointmentService.getAvailableTimeSlots(providerId, "2023-12-01");

        assertThat(result).hasSize(1);
        AvailableSlot slot = result.get(0);
        assertThat(slot.getStartTime()).isEqualTo(LocalTime.of(10, 0));
        assertThat(slot.getEndTime()).isEqualTo(LocalTime.of(10, 30));
        assertThat(slot.getDurationMinutes()).isEqualTo(30);
    }

    @Test
    void getAppointmentSlots_shouldReturnFormattedSlots() {
        UUID providerId = UUID.randomUUID();
        LocalDate targetDate = LocalDate.of(2023, 12, 1);
        Object[] slotData = {java.sql.Time.valueOf(LocalTime.of(10, 0)), 30};

        when(appointmentRepository.findAppointmentSlotsByProviderAndDate(providerId, targetDate))
                .thenReturn(List.<Object[]>of(slotData));

        List<AppointmentSlot> result = appointmentService.getAppointmentSlots(providerId, targetDate);

        assertThat(result).hasSize(1);
        AppointmentSlot slot = result.get(0);
        assertThat(slot.getStartTime()).isEqualTo(LocalTime.of(10, 0));
        assertThat(slot.getDurationMinutes()).isEqualTo(30);
    }

    @Test
    void getAllProviderAppointments_shouldReturnAllAppointments() {
        UUID providerId = UUID.randomUUID();
        List<Appointment> appointments = List.of(testAppointment);

        when(appointmentRepository.findByProviderIdOrderByAppointmentDateAscStartTimeAsc(providerId))
                .thenReturn(appointments);

        List<Appointment> result = appointmentService.getAllProviderAppointments(providerId);

        assertThat(result).isEqualTo(appointments);
    }

    @Test
    void getAppointmentsWithPatientNames_shouldReturnAppointmentData() {
        UUID providerId = UUID.randomUUID();
        List<Object[]> appointmentData = List.<Object[]>of(new Object[]{"Test Patient", testAppointment});

        when(appointmentRepository.findAppointmentsWithPatientNames(providerId))
                .thenReturn(appointmentData);

        List<Object[]> result = appointmentService.getAppointmentsWithPatientNames(providerId);

        assertThat(result).isEqualTo(appointmentData);
    }

    private ProviderWeeklySchedule createTestSchedule() {
        return ProviderWeeklySchedule.builder()
                .provider(testProvider)
                .dayOfWeek(DayOfWeek.MONDAY.getValue())
                .startTime(LocalTime.of(9, 0))
                .endTime(LocalTime.of(17, 0))
                .isActive(true)
                .build();
    }
}