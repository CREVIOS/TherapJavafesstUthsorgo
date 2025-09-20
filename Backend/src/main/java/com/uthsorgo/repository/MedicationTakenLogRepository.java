package com.uthsorgo.repository;

import com.uthsorgo.entity.MedicationTakenLog;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface MedicationTakenLogRepository extends JpaRepository<MedicationTakenLog, UUID> {

    @Query("SELECT mtl FROM MedicationTakenLog mtl " +
           "WHERE mtl.patient.id = :patientId " +
           "AND mtl.takenDate = :takenDate " +
           "ORDER BY mtl.takenTime ASC")
    List<MedicationTakenLog> findByPatientAndDate(@Param("patientId") UUID patientId, @Param("takenDate") LocalDate takenDate);

    @Query("SELECT mtl FROM MedicationTakenLog mtl " +
           "WHERE mtl.reminder.id = :reminderId " +
           "AND mtl.takenDate = :takenDate")
    Optional<MedicationTakenLog> findByReminderAndDate(@Param("reminderId") UUID reminderId, @Param("takenDate") LocalDate takenDate);

    @Query("SELECT mtl FROM MedicationTakenLog mtl " +
           "WHERE mtl.patient.id = :patientId " +
           "AND mtl.takenDate >= :startDate " +
           "AND mtl.takenDate <= :endDate " +
           "ORDER BY mtl.takenDate DESC, mtl.takenTime ASC")
    List<MedicationTakenLog> findByPatientAndDateRange(@Param("patientId") UUID patientId, 
                                                       @Param("startDate") LocalDate startDate, 
                                                       @Param("endDate") LocalDate endDate);

    @Query("SELECT COUNT(mtl) FROM MedicationTakenLog mtl " +
           "WHERE mtl.patient.id = :patientId " +
           "AND mtl.takenDate >= :startDate " +
           "AND mtl.takenDate <= :endDate " +
           "AND mtl.wasTaken = true")
    Long countTakenMedications(@Param("patientId") UUID patientId, 
                               @Param("startDate") LocalDate startDate, 
                               @Param("endDate") LocalDate endDate);

    @Query("SELECT COUNT(mtl) FROM MedicationTakenLog mtl " +
           "WHERE mtl.patient.id = :patientId " +
           "AND mtl.takenDate >= :startDate " +
           "AND mtl.takenDate <= :endDate")
    Long countTotalMedications(@Param("patientId") UUID patientId, 
                               @Param("startDate") LocalDate startDate, 
                               @Param("endDate") LocalDate endDate);

    @Query("SELECT mtl FROM MedicationTakenLog mtl " +
           "WHERE mtl.patient.id = :patientId " +
           "AND mtl.wasTaken = false " +
           "AND mtl.takenDate < :currentDate " +
           "ORDER BY mtl.takenDate DESC")
    List<MedicationTakenLog> findMissedMedications(@Param("patientId") UUID patientId, @Param("currentDate") LocalDate currentDate);
}
