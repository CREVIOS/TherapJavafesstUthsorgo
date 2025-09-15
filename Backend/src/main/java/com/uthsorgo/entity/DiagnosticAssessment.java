package com.uthsorgo.entity;

import com.uthsorgo.entity.enums.InputType;
import com.uthsorgo.entity.enums.UrgencyLevel;
import com.uthsorgo.user.PatientUser;
import com.uthsorgo.user.ProviderUser;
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

import java.math.BigDecimal;
import java.time.Instant;
import java.util.Map;
import java.util.UUID;

/**
 * Diagnostic Assessment entity for AI-powered patient assessments.
 * 
 * @author Uthsorgo Team
 */
@Entity
@Table(name = "diagnostic_assessments", indexes = {
        @Index(name = "idx_diagnostic_patient_date", columnList = "patient_id, assessment_date DESC")
})
@EntityListeners(AuditingEntityListener.class)
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class DiagnosticAssessment {

    @Id
    @GeneratedValue(strategy = GenerationType.AUTO)
    @Column(name = "id", updatable = false, nullable = false)
    private UUID id;

    @NotNull(message = "Patient is required")
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "patient_id", nullable = false, referencedColumnName = "user_id")
    private PatientUser patient;

    @NotNull(message = "Input type is required")
    @Enumerated(EnumType.STRING)
    @Column(name = "input_type", nullable = false)
    private InputType inputType;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "input_data", columnDefinition = "JSONB")
    private Map<String, Object> inputData;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "ai_diagnosis", columnDefinition = "JSONB")
    private Map<String, Object> aiDiagnosis;

    @Column(name = "confidence_score", precision = 5, scale = 4)
    private BigDecimal confidenceScore;

    @Enumerated(EnumType.STRING)
    @Column(name = "urgency_level")
    private UrgencyLevel urgencyLevel;

    @Column(name = "requires_immediate_attention", nullable = false)
    @Builder.Default
    private Boolean requiresImmediateAttention = false;

    @Column(name = "assessment_date", nullable = false)
    @Builder.Default
    private Instant assessmentDate = Instant.now();

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "reviewed_by", referencedColumnName = "user_id")
    private ProviderUser reviewedBy;

    /**
     * Mark as requiring immediate attention.
     */
    public void requireImmediateAttention() {
        this.requiresImmediateAttention = true;
    }

    /**
     * Check if assessment requires immediate attention.
     */
    public boolean requiresImmediateAttention() {
        return Boolean.TRUE.equals(requiresImmediateAttention);
    }

    /**
     * Check if assessment has been reviewed by a provider.
     */
    public boolean isReviewed() {
        return reviewedBy != null;
    }

    /**
     * Check if assessment indicates urgent condition.
     */
    public boolean isUrgent() {
        return urgencyLevel == UrgencyLevel.HIGH || 
               urgencyLevel == UrgencyLevel.CRITICAL || 
               urgencyLevel == UrgencyLevel.EMERGENCY;
    }
}