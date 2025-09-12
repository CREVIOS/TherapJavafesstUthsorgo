package com.uthsorgo.repository;

import com.uthsorgo.entity.Appointment;
import com.uthsorgo.entity.enums.AppointmentStatus;
import com.uthsorgo.user.PatientUser;
import com.uthsorgo.user.ProviderUser;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface AppointmentRepository extends JpaRepository<Appointment, UUID> {

       List<Appointment> findByPatientAndStatusIn(PatientUser patient, List<AppointmentStatus> statuses);

       List<Appointment> findByProviderAndStatusIn(ProviderUser provider, List<AppointmentStatus> statuses);

       @Query("SELECT a FROM Appointment a WHERE a.provider = :provider " +
                     "AND a.appointmentDate = :targetDate " +
                     "AND a.status IN (com.uthsorgo.entity.enums.AppointmentStatus.SCHEDULED, com.uthsorgo.entity.enums.AppointmentStatus.CONFIRMED)")
       List<Appointment> findProviderBookedSlots(@Param("provider") ProviderUser provider,
                     @Param("targetDate") java.time.LocalDate targetDate);

       @Query("SELECT a FROM Appointment a WHERE a.patient.id = :patientId " +
                     "AND a.appointmentDate >= CURRENT_DATE " +
                     "AND a.status IN (com.uthsorgo.entity.enums.AppointmentStatus.SCHEDULED, com.uthsorgo.entity.enums.AppointmentStatus.CONFIRMED) "
                     +
                     "ORDER BY a.appointmentDate ASC, a.startTime ASC")
       List<Appointment> findUpcomingAppointmentsByPatient(@Param("patientId") UUID patientId);

       @Query("SELECT a FROM Appointment a WHERE a.provider.id = :providerId " +
                     "AND a.appointmentDate >= CURRENT_DATE " +
                     "AND a.status IN (com.uthsorgo.entity.enums.AppointmentStatus.SCHEDULED, com.uthsorgo.entity.enums.AppointmentStatus.CONFIRMED) "
                     +
                     "ORDER BY a.appointmentDate ASC, a.startTime ASC")
       List<Appointment> findUpcomingAppointmentsByProvider(@Param("providerId") UUID providerId);
}