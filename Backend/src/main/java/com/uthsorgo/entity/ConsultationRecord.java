package com.uthsorgo.entity;

import com.uthsorgo.user.PatientUser;
import com.uthsorgo.user.ProviderUser;
import com.uthsorgo.entity.enums.ConsultationType;
import jakarta.persistence.*;
import jakarta.validation.constraints.NotNull;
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
import java.util.Map;
import java.util.UUID;

@Entity
@Table(name = "consultation_records", indexes = {
        @Index(name = "idx_consultation_appointment", columnList = "appointment_id")
})
@EntityListeners(AuditingEntityListener.class)
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ConsultationRecord {

    @Id
    @GeneratedValue(strategy = GenerationType.AUTO)
    @Column(name = "id", updatable = false, nullable = false)
    private UUID id;

    @NotNull(message = "Patient is required")
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "patient_id", nullable = false)
    private PatientUser patient;

    @NotNull(message = "Provider is required")
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "provider_id", nullable = false)
    private ProviderUser provider;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "appointment_id")
    private Appointment appointment;

    @NotNull(message = "Consultation type is required")
    @Enumerated(EnumType.STRING)
    @Column(name = "consultation_type", nullable = false, columnDefinition = "consultation_type")
    private ConsultationType consultationType;

    @Column(name = "chief_complaint", columnDefinition = "TEXT")
    private String chiefComplaint;

    @Column(name = "history_present_illness", columnDefinition = "TEXT")
    private String historyPresentIllness;

    @Column(name = "physical_examination", columnDefinition = "TEXT")
    private String physicalExamination;

    @Column(name = "assessment", columnDefinition = "TEXT")
    private String assessment;

    @Column(name = "plan", columnDefinition = "TEXT")
    private String plan;

    @Column(name = "prescription", columnDefinition = "TEXT")
    private String prescription;

    @Column(name = "follow_up_instructions", columnDefinition = "TEXT")
    private String followUpInstructions;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "vital_signs", columnDefinition = "JSONB")
    private Map<String, Object> vitalSigns;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "diagnostic_results", columnDefinition = "JSONB")
    private Map<String, Object> diagnosticResults;

    @Column(name = "duration_minutes")
    private Integer durationMinutes;

    @Column(name = "consultation_notes", columnDefinition = "TEXT")
    private String consultationNotes;

    @Column(name = "provider_notes", columnDefinition = "TEXT")
    private String providerNotes;

    @Column(name = "follow_up_required")
    @Builder.Default
    private Boolean followUpRequired = Boolean.FALSE;

    @Column(name = "next_appointment_recommended")
    private LocalDate nextAppointmentRecommended;

    @Column(name = "consultation_start")
    private Instant consultationStart;

    @Column(name = "consultation_end")
    private Instant consultationEnd;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "transcript", columnDefinition = "JSONB")
    private Map<String, Object> transcript;

    @CreatedDate
    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @PrePersist
    void onPrePersist() {
        if (createdAt == null) {
            createdAt = Instant.now();
        }
        if (followUpRequired == null) {
            followUpRequired = Boolean.FALSE;
        }
    }

    public boolean isTelemedicine() {
        return consultationType == ConsultationType.VIDEO || consultationType == ConsultationType.AUDIO
                || consultationType == ConsultationType.CHAT;
    }

    public boolean isEmergency() {
        return consultationType == ConsultationType.EMERGENCY;
    }
}