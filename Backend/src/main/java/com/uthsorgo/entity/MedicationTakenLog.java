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
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.UUID;

@Entity
@Table(name = "medication_taken_log", indexes = {
        @Index(name = "idx_taken_log_patient_date", columnList = "patient_id, taken_date"),
        @Index(name = "idx_taken_log_reminder_date", columnList = "reminder_id, taken_date")
})
@EntityListeners(AuditingEntityListener.class)
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class MedicationTakenLog {

    @Id
    @GeneratedValue(strategy = GenerationType.AUTO)
    @Column(name = "id", updatable = false, nullable = false)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "reminder_id", nullable = false)
    private MedicationReminder reminder;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "patient_id", referencedColumnName = "user_id", nullable = false)
    private PatientUser patient;

    @Column(name = "taken_date", nullable = false)
    private LocalDate takenDate;

    @Column(name = "taken_time")
    private LocalTime takenTime;

    @Column(name = "was_taken", nullable = false)
    private Boolean wasTaken;

    @CreatedDate
    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;
}
