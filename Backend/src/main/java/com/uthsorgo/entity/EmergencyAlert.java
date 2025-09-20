package com.uthsorgo.entity;

import com.uthsorgo.user.PatientUser;
import com.uthsorgo.entity.enums.UrgencyLevel;
import jakarta.persistence.*;
import jakarta.validation.constraints.NotBlank;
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
import java.util.Map;
import java.util.UUID;

@Entity
@Table(name = "emergency_alerts", indexes = {
        @Index(name = "idx_emergency_patient_severity", columnList = "patient_id, severity_level"),
        @Index(name = "idx_emergency_created", columnList = "created_at")
})
@EntityListeners(AuditingEntityListener.class)
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class EmergencyAlert {

    @Id
    @GeneratedValue(strategy = GenerationType.AUTO)
    @Column(name = "id", updatable = false, nullable = false)
    private UUID id;

    @NotNull(message = "Patient is required")
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "patient_id", nullable = false)
    private PatientUser patient;

    @NotNull(message = "Urgency level is required")
    @Enumerated(EnumType.STRING)
    @Column(name = "urgency_level", nullable = false)
    private UrgencyLevel urgencyLevel;

    @NotBlank(message = "Alert type is required")
    @Column(name = "alert_type", nullable = false, length = 100)
    private String alertType;

    @NotBlank(message = "Message is required")
    @Column(name = "message", nullable = false, columnDefinition = "TEXT")
    private String message;

    @Column(name = "severity_level")
    private Integer severityLevel;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "alert_data", columnDefinition = "JSONB")
    private Map<String, Object> alertData;

    @Transient
    private Boolean isResolved;

    @Column(name = "resolved_at")
    private Instant resolvedAt;

    @Column(name = "resolved_by")
    private String resolvedBy;

    @CreatedDate
    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    public void resolve(String resolvedBy) {
        this.resolvedAt = Instant.now();
        this.resolvedBy = resolvedBy;
        this.isResolved = true;
    }

    public Boolean getIsResolved() {
        if (this.resolvedAt != null)
            return true;
        return Boolean.TRUE.equals(isResolved);
    }

    public boolean isCritical() {
        return urgencyLevel == UrgencyLevel.CRITICAL;
    }

    public boolean isHighPriority() {
        return urgencyLevel == UrgencyLevel.HIGH || urgencyLevel == UrgencyLevel.CRITICAL;
    }

    // Additional getter/setter methods that are being used in the service layer
    public UUID getId() {
        return id;
    }

    public void setId(UUID id) {
        this.id = id;
    }

    public UrgencyLevel getUrgencyLevel() {
        return urgencyLevel;
    }

    public void setUrgencyLevel(UrgencyLevel urgencyLevel) {
        this.urgencyLevel = urgencyLevel;
    }

    public String getAlertType() {
        return alertType;
    }

    public void setAlertType(String alertType) {
        this.alertType = alertType;
    }

    public String getMessage() {
        return message;
    }

    public void setMessage(String message) {
        this.message = message;
    }

    public PatientUser getPatient() {
        return patient;
    }

    public void setPatient(PatientUser patient) {
        this.patient = patient;
    }
}