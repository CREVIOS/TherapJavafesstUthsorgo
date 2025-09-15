package com.uthsorgo.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.uthsorgo.user.PatientUser;
import com.uthsorgo.user.ProviderUser;
import jakarta.persistence.*;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.Map;
import java.util.UUID;

/**
 * Patient Medication entity for medication management.
 * 
 * @author Uthsorgo Team
 */
@Entity
@Table(name = "patient_medications", indexes = {
        @Index(name = "idx_medications_patient_active", columnList = "patient_id, is_active")
})
@EntityListeners(AuditingEntityListener.class)
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PatientMedication {

    @Id
    @GeneratedValue(strategy = GenerationType.AUTO)
    @Column(name = "id", updatable = false, nullable = false)
    private UUID id;

    @NotNull(message = "Patient is required")
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "patient_id", nullable = false, referencedColumnName = "user_id")
    @JsonIgnore
    private PatientUser patient;

    @NotBlank(message = "Medication name is required")
    @Size(max = 255, message = "Medication name must not exceed 255 characters")
    @Column(name = "medication_name", nullable = false, length = 255)
    private String medicationName;

    @NotBlank(message = "Dosage is required")
    @Size(max = 100, message = "Dosage must not exceed 100 characters")
    @Column(name = "dosage", nullable = false, length = 100)
    private String dosage;

    @NotBlank(message = "Frequency is required")
    @Size(max = 100, message = "Frequency must not exceed 100 characters")
    @Column(name = "frequency", nullable = false, length = 100)
    private String frequency;

    @NotNull(message = "Prescribing provider is required")
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "prescribed_by", nullable = false, referencedColumnName = "user_id")
    @JsonIgnore
    private ProviderUser prescribedBy;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "consultation_id")
    @JsonIgnore
    private ConsultationRecord consultation;

    @Column(name = "start_date")
    private LocalDate startDate;

    @Column(name = "end_date")
    private LocalDate endDate;

    @Column(name = "is_active", nullable = false)
    @Builder.Default
    private Boolean isActive = true;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "health_plan_id")
    @JsonIgnore
    private HealthPlan healthPlan;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "ai_safety_check", columnDefinition = "JSONB")
    private Map<String, Object> aiSafetyCheck;

    @Column(name = "notes", columnDefinition = "TEXT")
    private String notes;

    // Reminder-related fields
    @Column(name = "morning_time")
    private LocalTime morningTime;

    @Column(name = "afternoon_time")
    private LocalTime afternoonTime;

    @Column(name = "night_time")
    private LocalTime nightTime;

    @Column(name = "frequency_per_day")
    @Builder.Default
    private Integer frequencyPerDay = 1;

    @Column(name = "reminder_enabled")
    @Builder.Default
    private Boolean reminderEnabled = true;

    @CreatedDate
    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    /**
     * Check if medication is currently active.
     */
    public boolean isCurrentlyActive() {
        if (!Boolean.TRUE.equals(isActive)) {
            return false;
        }

        LocalDate now = LocalDate.now();
        if (startDate != null && now.isBefore(startDate)) {
            return false;
        }

        return endDate == null || !now.isAfter(endDate);
    }

    /**
     * Check if medication is ongoing (no end date).
     */
    public boolean isOngoing() {
        return endDate == null;
    }

    /**
     * Mark medication as discontinued.
     */
    public void discontinue() {
        this.isActive = false;
        this.endDate = LocalDate.now();
    }
}