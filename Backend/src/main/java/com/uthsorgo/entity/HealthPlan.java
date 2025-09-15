package com.uthsorgo.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.fasterxml.jackson.annotation.JsonProperty;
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
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;

import java.time.Instant;
import java.util.Map;
import java.util.UUID;

/**
 * Health Plan entity representing personalized health plans for patients.
 * 
 * @author Uthsorgo Team
 */
@Entity
@Table(name = "health_plans")
@EntityListeners(AuditingEntityListener.class)
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class HealthPlan {

    @Id
    @GeneratedValue(strategy = GenerationType.AUTO)
    @Column(name = "id", updatable = false, nullable = false)
    private UUID id;

    @NotNull(message = "Patient is required")
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "patient_id", nullable = false, referencedColumnName = "user_id")
    @JsonIgnore
    private PatientUser patient;

    @NotBlank(message = "Plan name is required")
    @Size(max = 100, message = "Plan name must not exceed 100 characters")
    @Column(name = "plan_name", nullable = false, length = 100)
    private String planName;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "dietary_plan", columnDefinition = "JSONB")
    private Map<String, Object> dietaryPlan;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "exercise_plan", columnDefinition = "JSONB")
    private Map<String, Object> exercisePlan;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "monitoring_schedule", columnDefinition = "JSONB")
    private Map<String, Object> monitoringSchedule;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "created_by", referencedColumnName = "user_id")
    @JsonIgnore
    private ProviderUser createdBy;

    @Column(name = "is_active", nullable = false)
    @Builder.Default
    private Boolean isActive = true;

    @CreatedDate
    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @LastModifiedDate
    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    // Expose scalar IDs for frontend without initializing lazy proxies
    @JsonProperty("patient_id")
    public java.util.UUID getPatientIdRef() {
        return patient != null ? patient.getId() : null;
    }

    @JsonProperty("created_by")
    public java.util.UUID getCreatedByIdRef() {
        return createdBy != null ? createdBy.getId() : null;
    }

    /**
     * Activate the health plan.
     */
    public void activate() {
        this.isActive = true;
    }

    /**
     * Deactivate the health plan.
     */
    public void deactivate() {
        this.isActive = false;
    }

    /**
     * Check if the health plan is active.
     */
    public boolean isActive() {
        return Boolean.TRUE.equals(isActive);
    }
}