package com.uthsorgo.repository;

import com.uthsorgo.entity.Appointment;
import com.uthsorgo.entity.enums.AppointmentStatus;
import com.uthsorgo.user.PatientUser;
import com.uthsorgo.user.ProviderUser;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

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
    
    @Query("SELECT a FROM Appointment a WHERE a.patient.id = :patientId " +
           "AND a.appointmentDate >= CURRENT_DATE " +
           "AND a.status IN ('SCHEDULED', 'CONFIRMED') " +
           "ORDER BY a.appointmentDate ASC, a.startTime ASC")
    List<Appointment> findUpcomingAppointmentsByPatient(@Param("patientId") UUID patientId);
    
    @Query("SELECT a FROM Appointment a WHERE a.provider.id = :providerId " +
           "AND a.appointmentDate >= CURRENT_DATE " +
           "AND a.status IN ('SCHEDULED', 'CONFIRMED') " +
           "ORDER BY a.appointmentDate ASC, a.startTime ASC")
    List<Appointment> findUpcomingAppointmentsByProvider(@Param("providerId") UUID providerId);
    
    @Query("SELECT a FROM Appointment a " +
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
}