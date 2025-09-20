package com.uthsorgo.repository;

import com.uthsorgo.entity.MedicationReminder;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalTime;
import java.util.List;
import java.util.UUID;

public interface MedicationReminderRepository extends JpaRepository<MedicationReminder, UUID> {

    @Query("SELECT DISTINCT r FROM MedicationReminder r " +
           "JOIN FETCH r.medication " +
           "JOIN FETCH r.patient " +
           "WHERE r.patient.id = :patientId AND r.scheduledTime BETWEEN :start AND :end ORDER BY r.scheduledTime")
    List<MedicationReminder> findForPatientBetween(
            @Param("patientId") UUID patientId,
            @Param("start") LocalTime start,
            @Param("end") LocalTime end);

    @Query("SELECT DISTINCT r FROM MedicationReminder r " +
           "JOIN FETCH r.medication " +
           "JOIN FETCH r.patient " +
           "WHERE r.isActive = true AND r.scheduledTime <= :until ORDER BY r.scheduledTime")
    List<MedicationReminder> findPendingUntil(@Param("until") LocalTime until);

    @Transactional
    @Modifying
    @Query("UPDATE MedicationReminder r SET r.isActive = false WHERE r.patient.id = :patientId AND r.medication.id = :medicationId")
    int disableAllForMedication(@Param("patientId") UUID patientId, @Param("medicationId") UUID medicationId);

    @Query("SELECT DISTINCT r FROM MedicationReminder r " +
           "JOIN FETCH r.medication " +
           "JOIN FETCH r.patient " +
           "WHERE r.patient.id = :patientId AND r.medication.id = :medicationId ORDER BY r.scheduledTime")
    List<MedicationReminder> findByPatientAndMedication(@Param("patientId") UUID patientId,
            @Param("medicationId") UUID medicationId);

    /**
     * Find today's medication schedule for a patient.
     * Uses JPQL with JOIN FETCH to eagerly load relationships and avoid lazy loading issues.
     * Note: This method will return all active reminders and filtering by day of week
     * should be done in the service layer or application logic.
     */
    @Query("SELECT DISTINCT mr FROM MedicationReminder mr " +
           "JOIN FETCH mr.medication pm " +
           "JOIN FETCH mr.patient p " +
           "WHERE mr.patient.id = :patientId " +
           "AND mr.isActive = true " +
           "AND mr.medicationActive = true " +
           "AND pm.isActive = true " +
           "ORDER BY mr.scheduledTime ASC")
    List<MedicationReminder> findTodaysScheduleForPatient(@Param("patientId") UUID patientId);

    /**
     * Find all active medication reminders for a patient (for debugging)
     */
    @Query("SELECT DISTINCT mr FROM MedicationReminder mr " +
           "JOIN FETCH mr.medication pm " +
           "JOIN FETCH mr.patient p " +
           "WHERE mr.patient.id = :patientId " +
           "ORDER BY mr.scheduledTime ASC")
    List<MedicationReminder> findAllForPatient(@Param("patientId") UUID patientId);
}
