package com.uthsorgo.service;

import com.uthsorgo.appointment.dto.AppointmentSlot;
import com.uthsorgo.appointment.dto.AvailableSlot;
import com.uthsorgo.entity.*;
import com.uthsorgo.entity.enums.AppointmentStatus;
import com.uthsorgo.repository.AppointmentRepository;
import com.uthsorgo.repository.ProviderUnavailableRepository;
import com.uthsorgo.repository.ProviderWeeklyScheduleRepository;
import com.uthsorgo.user.repository.ProviderUserRepository;
import com.uthsorgo.user.PatientUser;
import com.uthsorgo.user.ProviderUser;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional
public class AppointmentService {

    private final AppointmentRepository appointmentRepository;
    private final ProviderWeeklyScheduleRepository scheduleRepository;
    private final ProviderUnavailableRepository unavailableRepository;
    private final ProviderUserRepository providerRepo;

    public Appointment createAppointment(Appointment appointment) {
        if (!isProviderAvailable(appointment.getProvider(), appointment.getAppointmentTime(),
                appointment.getDurationMinutes())) {
            throw new IllegalArgumentException("Provider is not available at the requested time");
        }

        try {
            // Try regular save first
            return appointmentRepository.save(appointment);
        } catch (Exception e) {
            // If enum casting fails, use native query with explicit casting
            if (e.getMessage() != null && e.getMessage().contains("consultation_type")) {
                return createAppointmentWithCast(appointment);
            }
            throw e;
        }
    }

    private Appointment createAppointmentWithCast(Appointment appointment) {
        // Generate UUID if not present
        if (appointment.getId() == null) {
            appointment.setId(UUID.randomUUID());
        }

        // Set created time if not present
        if (appointment.getCreatedAt() == null) {
            appointment.setCreatedAt(java.time.Instant.now());
        }

        appointmentRepository.insertAppointmentWithCast(
                appointment.getId(),
                appointment.getPatient().getId(),
                appointment.getProvider().getId(),
                appointment.getAppointmentDate(),
                appointment.getStartTime(),
                appointment.getDurationMinutes(),
                appointment.getConsultationType().name(),
                appointment.getStatus().name(),
                appointment.getUrgencyLevel().name(),
                appointment.getNotes(),
                appointment.getVideoRoom(),
                appointment.getCreatedAt().atZone(java.time.ZoneId.systemDefault()).toLocalDateTime());

        // Return the created appointment
        return appointmentRepository.findById(appointment.getId()).orElse(appointment);
    }

    public Optional<Appointment> findById(UUID id) {
        if (id == null) {
            throw new IllegalArgumentException("Appointment id must not be null");
        }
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

    @Transactional(readOnly = true)
    public List<Appointment> getAllAppointmentsByPatient(UUID patientId) {
        return appointmentRepository.findAllAppointmentsByPatient(patientId);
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
                .findProviderUnavailabilityDuring(
                        provider,
                        appointmentTime.toLocalDate(),
                        appointmentTime.toLocalTime(),
                        endTime.toLocalTime());

        if (!unavailabilities.isEmpty()) {
            return false;
        }

        List<Appointment> existingAppointments = appointmentRepository
                .findProviderBookedSlots(provider, appointmentTime.toLocalDate());

        // Only consider a conflict if the requested time overlaps an existing
        // appointment
        LocalTime requestedStart = appointmentTime.toLocalTime();
        LocalTime requestedEnd = appointmentTime.toLocalTime().plusMinutes(durationMinutes);

        boolean hasConflict = existingAppointments.stream().anyMatch(appt -> isTimeSlotConflicting(
                requestedStart,
                requestedEnd,
                appt.getStartTime(),
                appt.getStartTime().plusMinutes(appt.getDurationMinutes())));

        return !hasConflict;
    }

    public ProviderWeeklySchedule createWeeklySchedule(ProviderWeeklySchedule schedule) {
        // Check for conflicts before saving
        if (hasScheduleConflict(schedule)) {
            throw new IllegalArgumentException(
                    "Schedule conflict: Another schedule already exists for this day and time range");
        }
        return scheduleRepository.save(schedule);
    }

    private boolean hasScheduleConflict(ProviderWeeklySchedule newSchedule) {
        List<ProviderWeeklySchedule> existingSchedules = scheduleRepository
                .findByProviderAndDayOfWeekAndIsActiveTrue(newSchedule.getProvider(), newSchedule.getDayOfWeek());

        return existingSchedules.stream()
                .anyMatch(existing -> isTimeOverlap(existing.getStartTime(), existing.getEndTime(),
                        newSchedule.getStartTime(), newSchedule.getEndTime()));
    }

    private boolean isTimeOverlap(LocalTime start1, LocalTime end1, LocalTime start2, LocalTime end2) {
        return start1.isBefore(end2) && start2.isBefore(end1);
    }

    public ProviderUnavailable createUnavailability(ProviderUnavailable unavailable) {
        return unavailableRepository.save(unavailable);
    }

    public List<ProviderWeeklySchedule> getProviderSchedule(ProviderUser provider) {
        return scheduleRepository.findByProviderAndIsActiveTrue(provider);
    }

    /**
     * Bulk update provider's weekly schedule.
     * This method first deletes all existing schedules for the provider,
     * then inserts the new schedules.
     *
     * @param provider     The provider to update schedules for
     * @param newSchedules List of new schedule entries to create
     * @return List of created schedule entries
     */
    public List<ProviderWeeklySchedule> bulkUpdateWeeklySchedule(ProviderUser provider,
            List<ProviderWeeklySchedule> newSchedules) {
        // Delete all existing schedules for this provider
        scheduleRepository.deleteAllByProviderId(provider.getId());

        // Create all new schedules
        for (ProviderWeeklySchedule schedule : newSchedules) {
            schedule.setProvider(provider);
        }

        return scheduleRepository.saveAll(newSchedules);
    }

    public List<ProviderUnavailable> getProviderUnavailability(ProviderUser provider) {
        return unavailableRepository.findByProvider(provider);
    }

    /**
     * Get appointments for a specific provider on a specific date.
     */
    public List<Appointment> getProviderAppointmentsByDate(UUID providerId, String dateString) {
        ProviderUser provider = providerRepo.findById(providerId)
                .orElseThrow(() -> new IllegalArgumentException("Provider not found"));

        LocalDate targetDate = LocalDate.parse(dateString);
        return appointmentRepository.findProviderBookedSlots(provider, targetDate);
    }

    /**
     * Get available time slots for a provider on a specific date.
     * This method uses the RPC function get_available_slots which handles all the
     * complex logic
     * for checking schedules, unavailabilities, and existing appointments at the
     * database level.
     * This is much more efficient than the previous Java-based calculation.
     */
    public List<AvailableSlot> getAvailableTimeSlots(UUID providerId, String dateString) {
        try {
            // Verify provider exists
            providerRepo.findById(providerId)
                    .orElseThrow(() -> new IllegalArgumentException("Provider not found"));

            LocalDate targetDate = LocalDate.parse(dateString);

            // Call the RPC function that handles all the complex logic
            List<Object[]> rpcResults = appointmentRepository.getAvailableSlotsRPC(providerId, targetDate);

            // Convert the RPC results to structured slots with duration
            return rpcResults.stream()
                    .map(row -> {
                        // The RPC function returns: slot_time, slot_end, duration_minutes
                        Object startObj = row[0];
                        Object endObj = row[1];
                        Object durObj = row[2];

                        LocalTime startTime;
                        if (startObj instanceof java.sql.Time) {
                            startTime = ((java.sql.Time) startObj).toLocalTime();
                        } else if (startObj instanceof LocalTime) {
                            startTime = (LocalTime) startObj;
                        } else {
                            startTime = LocalTime.parse(startObj.toString());
                        }

                        LocalTime endTime;
                        if (endObj instanceof java.sql.Time) {
                            endTime = ((java.sql.Time) endObj).toLocalTime();
                        } else if (endObj instanceof LocalTime) {
                            endTime = (LocalTime) endObj;
                        } else {
                            endTime = LocalTime.parse(endObj.toString());
                        }

                        Integer duration = (durObj instanceof Integer)
                                ? (Integer) durObj
                                : Integer.parseInt(durObj.toString());

                        return AvailableSlot.builder()
                                .startTime(startTime)
                                .endTime(endTime)
                                .durationMinutes(duration)
                                .build();
                    })
                    .collect(Collectors.toList());

        } catch (IllegalArgumentException e) {
            // Let IllegalArgumentException propagate as expected by tests
            throw e;
        } catch (Exception e) {
            // Log the error for debugging
            System.err.println("Error in getAvailableTimeSlots: " + e.getMessage());
            e.printStackTrace();
            throw new RuntimeException("Failed to get available time slots: " + e.getMessage(), e);
        }
    }

    /**
     * Get appointment slots (start_time, duration) for a provider on a specific
     * date.
     * This is an optimized method that fetches only the minimal data needed for
     * slot calculation.
     */
    public List<AppointmentSlot> getAppointmentSlots(UUID providerId, LocalDate targetDate) {
        List<Object[]> results = appointmentRepository.findAppointmentSlotsByProviderAndDate(providerId, targetDate);

        return results.stream()
                .map(row -> {
                    Object startObj = row[0];
                    LocalTime startTime;
                    if (startObj instanceof java.sql.Time) {
                        startTime = ((java.sql.Time) startObj).toLocalTime();
                    } else if (startObj instanceof LocalTime) {
                        startTime = (LocalTime) startObj;
                    } else {
                        startTime = LocalTime.parse(startObj.toString());
                    }
                    return new AppointmentSlot(startTime, (Integer) row[1]);
                })
                .collect(Collectors.toList());
    }

    /**
     * Check if two time slots are conflicting.
     */
    private boolean isTimeSlotConflicting(LocalTime start1, LocalTime end1, LocalTime start2, LocalTime end2) {
        // True overlap (half-open intervals): [start1, end1) intersects [start2, end2)
        return end1.isAfter(start2) && start1.isBefore(end2);
    }

    @Transactional(readOnly = true)
    public List<Appointment> getAllProviderAppointments(UUID providerId) {
        return appointmentRepository.findByProviderIdOrderByAppointmentDateAscStartTimeAsc(providerId);
    }

    @Transactional(readOnly = true)
    public List<Object[]> getAppointmentsWithPatientNames(UUID providerId) {
        return appointmentRepository.findAppointmentsWithPatientNames(providerId);
    }

    /**
     * Get total appointment count.
     */
    @Transactional(readOnly = true)
    public long getTotalAppointmentCount() {
        return appointmentRepository.count();
    }

    /**
     * Get appointment count for a specific date.
     */
    @Transactional(readOnly = true)
    public long getAppointmentCountForDate(LocalDate date) {
        return appointmentRepository.countByAppointmentDate(date);
    }

    /**
     * Get appointment count for a date range.
     */
    @Transactional(readOnly = true)
    public long getAppointmentCountForDateRange(LocalDate startDate, LocalDate endDate) {
        return appointmentRepository.countByAppointmentDateBetween(startDate, endDate);
    }

    /**
     * Get active appointment count (SCHEDULED, CONFIRMED, IN_PROGRESS).
     */
    @Transactional(readOnly = true)
    public long getActiveAppointmentCount() {
        return appointmentRepository.countByStatusIn(
                Arrays.asList(AppointmentStatus.SCHEDULED, AppointmentStatus.CONFIRMED, AppointmentStatus.IN_PROGRESS));
    }

    /**
     * Get completed appointment count.
     */
    @Transactional(readOnly = true)
    public long getCompletedAppointmentCount() {
        return appointmentRepository.countByStatus(AppointmentStatus.COMPLETED);
    }

    /**
     * Get cancelled appointment count.
     */
    @Transactional(readOnly = true)
    public long getCancelledAppointmentCount() {
        return appointmentRepository.countByStatus(AppointmentStatus.CANCELLED);
    }

    @Transactional(readOnly = true)
    public long countAppointmentsForDate(LocalDate date) {
        return appointmentRepository.countByAppointmentDate(date);
    }
}