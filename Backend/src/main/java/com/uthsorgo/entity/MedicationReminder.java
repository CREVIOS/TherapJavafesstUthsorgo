package com.uthsorgo.entity;

import com.fasterxml.jackson.databind.PropertyNamingStrategies;
import com.fasterxml.jackson.databind.annotation.JsonNaming;
import com.uthsorgo.user.PatientUser;
import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;
import org.springframework.data.annotation.LastModifiedDate;

import java.time.Instant;
import java.time.LocalTime;
import java.util.UUID;

@Entity
@Table(name = "medication_reminders", indexes = {
        @Index(name = "idx_medication_reminders_scheduled", columnList = "scheduled_time, is_active"),
        @Index(name = "idx_medication_reminders_patient_time", columnList = "patient_id, scheduled_time")
})
@EntityListeners(AuditingEntityListener.class)
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
@JsonNaming(PropertyNamingStrategies.SnakeCaseStrategy.class)
public class MedicationReminder {

    @Id
    @GeneratedValue(strategy = GenerationType.AUTO)
    @Column(name = "id", updatable = false, nullable = false)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "medication_id", nullable = false)
    private PatientMedication medication;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "patient_id", referencedColumnName = "user_id", nullable = false)
    private PatientUser patient;

    @Column(name = "scheduled_time", nullable = false)
    private LocalTime scheduledTime;

    @Column(name = "time_of_day", length = 50, nullable = false)
    private String timeOfDay; // morning, afternoon, night

    @Column(name = "is_active")
    @Builder.Default
    private Boolean isActive = true;

    @Column(name = "medication_active")
    @Builder.Default
    private Boolean medicationActive = true;

    // JSON property aliases for frontend compatibility
    @com.fasterxml.jackson.annotation.JsonProperty("reminder_active")
    public Boolean getReminderActive() {
        return isActive;
    }

    @Column(name = "days_of_week", columnDefinition = "integer[]")
    @Builder.Default
    private Integer[] daysOfWeek = {1, 2, 3, 4, 5, 6, 7}; // Default to all days

    @Column(name = "last_sent_at")
    private Instant lastSentAt;

    @Column(name = "last_taken_at")
    private Instant lastTakenAt;

    @Column(name = "last_missed_at")
    private Instant lastMissedAt;

    @Column(name = "total_sent_count")
    @Builder.Default
    private Integer totalSentCount = 0;

    @Column(name = "total_taken_count")
    @Builder.Default
    private Integer totalTakenCount = 0;

    @Column(name = "total_missed_count")
    @Builder.Default
    private Integer totalMissedCount = 0;

    @Column(name = "last_notes")
    private String lastNotes;

    @CreatedDate
    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @LastModifiedDate
    @Column(name = "updated_at")
    private Instant updatedAt;
}
