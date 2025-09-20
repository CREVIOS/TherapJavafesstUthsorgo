package com.uthsorgo.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.uthsorgo.entity.enums.UrgencyLevel;
import com.uthsorgo.user.PatientUser;
import jakarta.persistence.*;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

/**
 * Health Metric entity for storing patient health measurements.
 * 
 * @author Uthsorgo Team
 */
@Entity
@Table(name = "health_metrics", indexes = {
        @Index(name = "idx_health_metrics_patient_recent", columnList = "patient_id, timestamp DESC")
})
@EntityListeners(AuditingEntityListener.class)
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class HealthMetric {

    @Id
    @GeneratedValue(strategy = GenerationType.AUTO)
    @Column(name = "id", updatable = false, nullable = false)
    private UUID id;

    @NotNull(message = "Patient is required")
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "patient_id", nullable = false, referencedColumnName = "user_id")
    @JsonIgnore
    private PatientUser patient;

    @NotBlank(message = "Metric type is required")
    @Size(max = 50, message = "Metric type must not exceed 50 characters")
    @Column(name = "metric_type", nullable = false, length = 50)
    private String metricType;

    @NotNull(message = "Value is required")
    @Column(name = "value", nullable = false, precision = 10, scale = 2)
    private BigDecimal value;

    @Size(max = 20, message = "Unit must not exceed 20 characters")
    @Column(name = "unit", length = 20)
    private String unit;

    @Column(name = "timestamp", nullable = false)
    @Builder.Default
    private Instant timestamp = Instant.now();

    @Enumerated(EnumType.STRING)
    @Column(name = "urgency_level", nullable = false)
    @Builder.Default
    private UrgencyLevel urgencyLevel = UrgencyLevel.LOW;

    /**
     * Check if this metric indicates an urgent condition.
     */
    public boolean isUrgent() {
        return urgencyLevel == UrgencyLevel.HIGH || 
               urgencyLevel == UrgencyLevel.CRITICAL || 
               urgencyLevel == UrgencyLevel.EMERGENCY;
    }

    /**
     * Check if this metric indicates a critical condition.
     */
    public boolean isCritical() {
        return urgencyLevel == UrgencyLevel.CRITICAL || 
               urgencyLevel == UrgencyLevel.EMERGENCY;
    }
}