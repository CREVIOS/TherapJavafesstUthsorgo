package com.uthsorgo.entity;

import com.uthsorgo.user.PatientUser;
import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;

import java.time.Instant;
import java.time.OffsetTime;
import java.util.UUID;

@Entity
@Table(name = "medication_reminders", indexes = {
        @Index(name = "idx_medication_reminders_scheduled", columnList = "scheduled_time, reminder_active"),
        @Index(name = "idx_medication_reminders_patient_time", columnList = "patient_id, scheduled_time")
})
@EntityListeners(AuditingEntityListener.class)
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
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
    private OffsetTime scheduledTime;

    @Column(name = "time_of_day", length = 20, nullable = false)
    private String timeOfDay; // morning, afternoon, night

    @Column(name = "reminder_active")
    @Builder.Default
    private Boolean reminderActive = true;

    @Column(name = "medication_active")
    @Builder.Default
    private Boolean medicationActive = true;

    @Column(name = "days_of_week", columnDefinition = "integer[]")
    @Builder.Default
    private Integer[] daysOfWeek = {1, 2, 3, 4, 5, 6, 7}; // Default to all days

    @CreatedDate
    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;
}
