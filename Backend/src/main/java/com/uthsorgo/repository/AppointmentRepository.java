package com.uthsorgo.repository;

import com.uthsorgo.entity.Appointment;
import com.uthsorgo.entity.enums.AppointmentStatus;
import com.uthsorgo.user.PatientUser;
import com.uthsorgo.user.ProviderUser;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalTime;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Repository
public interface AppointmentRepository extends JpaRepository<Appointment, UUID> {

        List<Appointment> findByPatientAndStatusIn(PatientUser patient, List<AppointmentStatus> statuses);

        List<Appointment> findByProviderAndStatusIn(ProviderUser provider, List<AppointmentStatus> statuses);

        @Query("SELECT a FROM Appointment a WHERE a.provider = :provider " +
                        "AND a.appointmentDate = :targetDate " +
                        "AND a.status IN ('SCHEDULED', 'CONFIRMED')")
        List<Appointment> findProviderBookedSlots(@Param("provider") ProviderUser provider,
                        @Param("targetDate") java.time.LocalDate targetDate);

        @Query("SELECT a FROM Appointment a " +
                        "JOIN FETCH a.patient " +
                        "JOIN FETCH a.provider " +
                        "WHERE a.patient.id = :patientId " +
                        "AND a.appointmentDate >= CURRENT_DATE " +
                        "AND a.status IN ('SCHEDULED', 'CONFIRMED') " +
                        "ORDER BY a.appointmentDate ASC, a.startTime ASC")
        List<Appointment> findUpcomingAppointmentsByPatient(@Param("patientId") UUID patientId);

        @Query("SELECT a FROM Appointment a " +
                        "JOIN FETCH a.patient " +
                        "JOIN FETCH a.provider " +
                        "WHERE a.provider.id = :providerId " +
                        "AND a.appointmentDate >= CURRENT_DATE " +
                        "AND a.status IN ('SCHEDULED', 'CONFIRMED') " +
                        "ORDER BY a.appointmentDate ASC, a.startTime ASC")
        List<Appointment> findUpcomingAppointmentsByProvider(@Param("providerId") UUID providerId);

        @Query("SELECT a FROM Appointment a " +
                        "JOIN FETCH a.patient " +
                        "JOIN FETCH a.provider " +
                        "WHERE a.provider.id = :providerId " +
                        "ORDER BY a.appointmentDate ASC, a.startTime ASC")
        List<Appointment> findByProviderIdOrderByAppointmentDateAscStartTimeAsc(@Param("providerId") UUID providerId);

        @Query("SELECT a.id, a.appointmentDate, a.startTime, a.durationMinutes, a.consultationType, " +
                        "a.status, a.urgencyLevel, a.notes, a.patient.id, p.name " +
                        "FROM Appointment a " +
                        "JOIN a.patient p " +
                        "WHERE a.provider.id = :providerId " +
                        "ORDER BY a.appointmentDate ASC, a.startTime ASC")
        List<Object[]> findAppointmentsWithPatientNames(@Param("providerId") UUID providerId);

        /**
         * Optimized query to fetch only appointment slots (start_time, duration)
         * for slot calculation purposes.
         */
        @Query("SELECT a.startTime, a.durationMinutes FROM Appointment a " +
                        "WHERE a.provider.id = :providerId " +
                        "AND a.appointmentDate = :targetDate " +
                        "AND a.status IN ('SCHEDULED', 'CONFIRMED')")
        List<Object[]> findAppointmentSlotsByProviderAndDate(@Param("providerId") UUID providerId,
                        @Param("targetDate") java.time.LocalDate targetDate);

        @Query("SELECT a FROM Appointment a " +
                        "JOIN FETCH a.patient " +
                        "JOIN FETCH a.provider " +
                        "WHERE a.patient.id = :patientId " +
                        "ORDER BY a.appointmentDate DESC, a.startTime DESC")
        List<Appointment> findAllAppointmentsByPatient(@Param("patientId") UUID patientId);

        @Modifying
        @Transactional
        @Query(value = "INSERT INTO appointments " +
                        "(id, patient_id, provider_id, appointment_date, start_time, duration_minutes, " +
                        "consultation_type, status, urgency_level, notes, video_room, created_at) " +
                        "VALUES (:id, :patientId, :providerId, :appointmentDate, :startTime, :durationMinutes, " +
                        "CAST(:consultationType AS consultation_type), CAST(:status AS appointment_status), " +
                        "CAST(:urgencyLevel AS urgency_level), :notes, :videoRoom, :createdAt)", nativeQuery = true)
        void insertAppointmentWithCast(@Param("id") UUID id,
                        @Param("patientId") UUID patientId,
                        @Param("providerId") UUID providerId,
                        @Param("appointmentDate") LocalDate appointmentDate,
                        @Param("startTime") LocalTime startTime,
                        @Param("durationMinutes") Integer durationMinutes,
                        @Param("consultationType") String consultationType,
                        @Param("status") String status,
                        @Param("urgencyLevel") String urgencyLevel,
                        @Param("notes") String notes,
                        @Param("videoRoom") String videoRoom,
                        @Param("createdAt") LocalDateTime createdAt);

        /**
         * Call the RPC function get_available_slots to get available time slots for a
         * provider on a specific date.
         * This uses the database function that handles all the complex logic for
         * checking schedules,
         * unavailabilities, and existing appointments.
         */
        @Query(value = "SELECT * FROM get_available_slots(:providerId, :targetDate)", nativeQuery = true)
        List<Object[]> getAvailableSlotsRPC(@Param("providerId") UUID providerId,
                        @Param("targetDate") LocalDate targetDate);

        /**
         * Find active patients for a provider who have at least one COMPLETED
         * appointment,
         * returning only the latest COMPLETED appointment per patient.
         * Returns tuples (patient_id, appointment_id).
         */
        @Query(value = "\n" +
                        "WITH latest_completed AS (\n" +
                        "  SELECT a.patient_id, a.id AS appointment_id,\n" +
                        "         ROW_NUMBER() OVER (PARTITION BY a.patient_id ORDER BY a.appointment_date DESC, a.start_time DESC) AS rn\n"
                        +
                        "  FROM appointments a\n" +
                        "  JOIN users u ON u.id = a.patient_id\n" +
                        "  WHERE a.provider_id = :providerId\n" +
                        "    AND a.status = 'COMPLETED'\n" +
                        "    AND u.is_active = TRUE\n" +
                        ")\n" +
                        "SELECT patient_id, appointment_id\n" +
                        "FROM latest_completed\n" +
                        "WHERE rn = 1\n", nativeQuery = true)
        List<Object[]> findActivePatientsLatestCompleted(@Param("providerId") UUID providerId);

        /**
         * Fetch provider-facing patient row details for active patients who had a
         * COMPLETED appointment
         * with the provider, using only the latest one per patient.
         */
        @Query(value = "\n" +
                        "WITH latest_completed AS (\n" +
                        "  SELECT a.patient_id, a.id AS appointment_id, a.appointment_date, a.status,\n" +
                        "         ROW_NUMBER() OVER (PARTITION BY a.patient_id ORDER BY a.appointment_date DESC, a.start_time DESC) AS rn\n"
                        +
                        "  FROM appointments a\n" +
                        "  JOIN users u ON u.id = a.patient_id\n" +
                        "  WHERE a.provider_id = :providerId\n" +
                        "    AND a.status = 'COMPLETED'\n" +
                        "    AND u.is_active = TRUE\n" +
                        ")\n" +
                        "SELECT u.id AS patient_id, u.name AS patient_name,\n" +
                        "       (EXTRACT(YEAR FROM CURRENT_DATE) - EXTRACT(YEAR FROM pu.date_of_birth))::int AS age_years,\n"
                        +
                        "       pu.gender::text AS gender, u.phone, u.email,\n" +
                        "       lc.appointment_date AS last_visit_date, lc.status AS last_visit_status,\n" +
                        "       u.is_active AS active,\n" +
                        "       (pu.medical_history->'conditions')::text AS conditions_text\n" +
                        "FROM latest_completed lc\n" +
                        "JOIN users u ON u.id = lc.patient_id\n" +
                        "JOIN patient_users pu ON pu.user_id = u.id\n" +
                        "WHERE lc.rn = 1\n" +
                        "ORDER BY lc.appointment_date DESC\n", nativeQuery = true)
        List<Object[]> findProviderPatientRows(@Param("providerId") UUID providerId);

        /**
         * Count appointments by appointment date.
         */
        long countByAppointmentDate(LocalDate appointmentDate);

        /**
         * Count appointments by appointment date range.
         */
        long countByAppointmentDateBetween(LocalDate startDate, LocalDate endDate);

        /**
         * Count appointments by status.
         */
        long countByStatus(AppointmentStatus status);

        /**
         * Count appointments by status list.
         */
        long countByStatusIn(List<AppointmentStatus> statuses);
}