package com.uthsorgo.service;

import com.uthsorgo.entity.*;
import com.uthsorgo.entity.enums.AppointmentStatus;
import com.uthsorgo.repository.AppointmentRepository;
import com.uthsorgo.repository.ProviderUnavailableRepository;
import com.uthsorgo.repository.ProviderWeeklyScheduleRepository;
import com.uthsorgo.user.PatientUser;
import com.uthsorgo.user.ProviderUser;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.DayOfWeek;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.Arrays;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Transactional
public class AppointmentService {

    private final AppointmentRepository appointmentRepository;
    private final ProviderWeeklyScheduleRepository scheduleRepository;
    private final ProviderUnavailableRepository unavailableRepository;

    public Appointment createAppointment(Appointment appointment) {
        if (!isProviderAvailable(appointment.getProvider(), appointment.getAppointmentTime(),
                appointment.getDurationMinutes())) {
            throw new IllegalArgumentException("Provider is not available at the requested time");
        }
        return appointmentRepository.save(appointment);
    }

    public Optional<Appointment> findById(UUID id) {
        return appointmentRepository.findById(id);
    }

    public List<Appointment> getPatientAppointments(PatientUser patient) {
        return appointmentRepository.findByPatientAndStatusIn(patient,
                Arrays.asList(AppointmentStatus.SCHEDULED, AppointmentStatus.CONFIRMED));
    }

    public List<Appointment> getProviderAppointments(ProviderUser provider) {
        return appointmentRepository.findByProviderAndStatusIn(provider,
                Arrays.asList(AppointmentStatus.SCHEDULED, AppointmentStatus.CONFIRMED));
    }

    public List<Appointment> getUpcomingPatientAppointments(UUID patientId) {
        return appointmentRepository.findUpcomingAppointmentsByPatient(patientId);
    }

    public List<Appointment> getUpcomingProviderAppointments(UUID providerId) {
        return appointmentRepository.findUpcomingAppointmentsByProvider(providerId);
    }

    public Appointment updateAppointment(Appointment appointment) {
        return appointmentRepository.save(appointment);
    }

    public void cancelAppointment(UUID appointmentId) {
        Optional<Appointment> appointment = appointmentRepository.findById(appointmentId);
        appointment.ifPresent(apt -> {
            apt.setStatus(AppointmentStatus.CANCELLED);
            appointmentRepository.save(apt);
        });
    }

    public void confirmAppointment(UUID appointmentId) {
        Optional<Appointment> appointment = appointmentRepository.findById(appointmentId);
        appointment.ifPresent(apt -> {
            apt.setStatus(AppointmentStatus.CONFIRMED);
            appointmentRepository.save(apt);
        });
    }

    @Transactional(readOnly = true)
    public boolean isProviderAvailable(ProviderUser provider, LocalDateTime appointmentTime, Integer durationMinutes) {
        DayOfWeek dayOfWeek = appointmentTime.getDayOfWeek();
        LocalTime time = appointmentTime.toLocalTime();
        LocalDateTime endTime = appointmentTime.plusMinutes(durationMinutes);

        // Our DB stores day_of_week as 1..7 (Mon..Sun). Java DayOfWeek.getValue() is
        // 1..7 (Mon..Sun) too.
        Integer dayOfWeekValue = dayOfWeek.getValue();
        List<ProviderWeeklySchedule> schedules = scheduleRepository
                .findByProviderAndDayOfWeekAndIsActiveTrue(provider, dayOfWeekValue);

        boolean withinSchedule = schedules.stream()
                .anyMatch(schedule -> schedule.isTimeSlotWithin(time) &&
                        schedule.isTimeSlotWithin(endTime.toLocalTime()));

        if (!withinSchedule) {
            return false;
        }

        List<ProviderUnavailable> unavailabilities = unavailableRepository
                .findProviderUnavailabilityDuring(provider, appointmentTime, endTime);

        if (!unavailabilities.isEmpty()) {
            return false;
        }

        List<Appointment> existingAppointments = appointmentRepository
                .findProviderBookedSlots(provider, appointmentTime.toLocalDate());

        return existingAppointments.isEmpty();
    }

    public ProviderWeeklySchedule createWeeklySchedule(ProviderWeeklySchedule schedule) {
        return scheduleRepository.save(schedule);
    }

    public ProviderUnavailable createUnavailability(ProviderUnavailable unavailable) {
        return unavailableRepository.save(unavailable);
    }

    public List<ProviderWeeklySchedule> getProviderSchedule(ProviderUser provider) {
        return scheduleRepository.findByProviderAndIsActiveTrue(provider);
    }

    @Transactional(readOnly = true)
    public List<Appointment> getAllProviderAppointments(UUID providerId) {
        return appointmentRepository.findByProviderIdOrderByAppointmentDateAscStartTimeAsc(providerId);
    }
    
    @Transactional(readOnly = true)
    public List<Object[]> getAppointmentsWithPatientNames(UUID providerId) {
        return appointmentRepository.findAppointmentsWithPatientNames(providerId);
    }
}