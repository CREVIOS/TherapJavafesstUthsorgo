package com.uthsorgo.entity;

import com.uthsorgo.entity.enums.AppointmentStatus;
import com.uthsorgo.entity.enums.ConsultationType;
import com.uthsorgo.entity.enums.UrgencyLevel;
import com.uthsorgo.user.PatientUser;
import com.uthsorgo.user.ProviderUser;
import jakarta.persistence.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.UUID;

/**
 * Appointment entity for managing patient-provider appointments.
 * 
 * @author Uthsorgo Team
 */
@Entity
@Table(name = "appointments", indexes = {
        @Index(name = "idx_appointments_provider_slot", columnList = "provider_id, appointment_date, start_time"),
        @Index(name = "idx_appointments_patient_recent", columnList = "patient_id, appointment_date DESC, status")
})
@EntityListeners(AuditingEntityListener.class)
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Appointment {

    @Id
    @GeneratedValue(strategy = GenerationType.AUTO)
    @Column(name = "id", updatable = false, nullable = false)
    private UUID id;

    @NotNull(message = "Patient is required")
    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "patient_id", nullable = false, referencedColumnName = "user_id")
    private PatientUser patient;

    @NotNull(message = "Provider is required")
    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "provider_id", nullable = false, referencedColumnName = "user_id")
    private ProviderUser provider;

    @NotNull(message = "Appointment date is required")
    @Column(name = "appointment_date", nullable = false)
    private LocalDate appointmentDate;

    @NotNull(message = "Start time is required")
    @Column(name = "start_time", nullable = false)
    private LocalTime startTime;

    @Positive(message = "Duration must be positive")
    @Column(name = "duration_minutes", nullable = false)
    @Builder.Default
    private Integer durationMinutes = 30;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.NAMED_ENUM)
    @Column(name = "consultation_type", nullable = false, columnDefinition = "consultation_type")
    @Builder.Default
    private ConsultationType consultationType = ConsultationType.VIDEO;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.NAMED_ENUM)
    @Column(name = "status", nullable = false, columnDefinition = "appointment_status")
    @Builder.Default
    private AppointmentStatus status = AppointmentStatus.SCHEDULED;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.NAMED_ENUM)
    @Column(name = "urgency_level", nullable = false, columnDefinition = "urgency_level")
    @Builder.Default
    private UrgencyLevel urgencyLevel = UrgencyLevel.LOW;

    @Column(name = "notes", columnDefinition = "TEXT")
    private String notes;

    @Column(name = "video_room")
    private String videoRoom;

    @CreatedDate
    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    // Optional link to a consultation record created for this appointment
    @Column(name = "related_consultation_id")
    private UUID relatedConsultationId;

    /**
     * Confirm the appointment.
     */
    public void confirm() {
        this.status = AppointmentStatus.CONFIRMED;
    }

    /**
     * Start the appointment.
     */
    public void start() {
        this.status = AppointmentStatus.IN_PROGRESS;
    }

    /**
     * Complete the appointment.
     */
    public void complete() {
        this.status = AppointmentStatus.COMPLETED;
    }

    /**
     * Cancel the appointment.
     */
    public void cancel() {
        this.status = AppointmentStatus.CANCELLED;
    }

    /**
     * Mark as no-show.
     */
    public void markNoShow() {
        this.status = AppointmentStatus.NO_SHOW;
    }

    /**
     * Check if appointment is active (not cancelled or no-show).
     */
    public boolean isActive() {
        return status != AppointmentStatus.CANCELLED && status != AppointmentStatus.NO_SHOW;
    }

    /**
     * Check if appointment is urgent.
     */
    public boolean isUrgent() {
        return urgencyLevel == UrgencyLevel.HIGH ||
                urgencyLevel == UrgencyLevel.CRITICAL ||
                urgencyLevel == UrgencyLevel.EMERGENCY;
    }

    /**
     * Get the full appointment time as LocalDateTime.
     */
    public java.time.LocalDateTime getAppointmentTime() {
        return appointmentDate.atTime(startTime);
    }

    // Additional getter/setter methods that are being used in the service layer
    public UUID getId() {
        return id;
    }

    public void setId(UUID id) {
        this.id = id;
    }

    public PatientUser getPatient() {
        return patient;
    }

    public void setPatient(PatientUser patient) {
        this.patient = patient;
    }

    public ProviderUser getProvider() {
        return provider;
    }

    public void setProvider(ProviderUser provider) {
        this.provider = provider;
    }

    public LocalDate getAppointmentDate() {
        return appointmentDate;
    }

    public void setAppointmentDate(LocalDate appointmentDate) {
        this.appointmentDate = appointmentDate;
    }

    public LocalTime getStartTime() {
        return startTime;
    }

    public void setStartTime(LocalTime startTime) {
        this.startTime = startTime;
    }

    public Integer getDurationMinutes() {
        return durationMinutes;
    }

    public void setDurationMinutes(Integer durationMinutes) {
        this.durationMinutes = durationMinutes;
    }

    public ConsultationType getConsultationType() {
        return consultationType;
    }

    public void setConsultationType(ConsultationType consultationType) {
        this.consultationType = consultationType;
    }

    public AppointmentStatus getStatus() {
        return status;
    }

    public void setStatus(AppointmentStatus status) {
        this.status = status;
    }

    public UrgencyLevel getUrgencyLevel() {
        return urgencyLevel;
    }

    public void setUrgencyLevel(UrgencyLevel urgencyLevel) {
        this.urgencyLevel = urgencyLevel;
    }

    public String getNotes() {
        return notes;
    }

    public void setNotes(String notes) {
        this.notes = notes;
    }

    public String getVideoRoom() {
        return videoRoom;
    }

    public void setVideoRoom(String videoRoom) {
        this.videoRoom = videoRoom;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(Instant createdAt) {
        this.createdAt = createdAt;
    }
}