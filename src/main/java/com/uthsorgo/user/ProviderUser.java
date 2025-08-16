package com.uthsorgo.user;

import com.uthsorgo.matching.enums.UrgencyLevel;
import com.uthsorgo.user.enums.UserRole;
import jakarta.persistence.*;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.EqualsAndHashCode;
import lombok.NoArgsConstructor;
import lombok.experimental.SuperBuilder;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.util.List;
import java.util.Map;

/**
 * Provider User entity extending the base User class.
 * 
 * This entity maps to the 'provider_users' table and contains
 * provider-specific information including:
 * - Medical specialization and credentials
 * - Availability schedules
 * - Supported urgency levels
 * - Professional qualifications
 * 
 * @author Uthsorgo Team
 */
@Entity
@Table(name = "provider_users", indexes = {
        @Index(name = "idx_provider_users_specialization", columnList = "specialization"),
        @Index(name = "idx_provider_users_location", columnList = "location")
})
@PrimaryKeyJoinColumn(name = "user_id")
@DiscriminatorValue("PROVIDER")
@Data
@EqualsAndHashCode(callSuper = true)
@NoArgsConstructor
@AllArgsConstructor
@SuperBuilder
public class ProviderUser extends User {

    @NotBlank(message = "Specialization is required")
    @Size(max = 255, message = "Specialization must not exceed 255 characters")
    @Column(name = "specialization", nullable = false, length = 255)
    private String specialization;

    @NotBlank(message = "License number is required")
    @Size(max = 100, message = "License number must not exceed 100 characters")
    @Column(name = "license_number", unique = true, nullable = false, length = 100)
    private String licenseNumber;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "availability", columnDefinition = "JSONB")
    private Map<String, Object> availability;

    @Size(max = 255, message = "Location must not exceed 255 characters")
    @Column(name = "location", length = 255)
    private String location;

    @Column(name = "qualifications", columnDefinition = "TEXT[]")
    @Convert(converter = StringListConverter.class)
    private List<String> qualifications;

    @Positive(message = "Experience years must be positive")
    @Column(name = "experience_years")
    private Integer experienceYears;

    @Enumerated(EnumType.STRING)
    @Column(name = "urgency_support", columnDefinition = "urgency_level[]")
    @Convert(converter = UrgencyLevelListConverter.class)
    private List<UrgencyLevel> urgencySupport;

    @Positive(message = "Max patients per day must be positive")
    @Column(name = "max_patients_per_day")
    @Builder.Default
    private Integer maxPatientsPerDay = 20;

    /**
     * Constructor for creating a new provider user.
     */
    public ProviderUser(String email, String name, String phone, String specialization,
            String licenseNumber, String location, Integer experienceYears) {
        super();
        setEmail(email);
        setName(name);
        setPhone(phone);
        setRole(UserRole.PROVIDER);
        this.specialization = specialization;
        this.licenseNumber = licenseNumber;
        this.location = location;
        this.experienceYears = experienceYears;
        this.urgencySupport = List.of(UrgencyLevel.ROUTINE, UrgencyLevel.URGENT);
    }

    /**
     * Check if provider supports a specific urgency level.
     */
    public boolean supportsUrgencyLevel(UrgencyLevel urgencyLevel) {
        return urgencySupport != null && urgencySupport.contains(urgencyLevel);
    }

    /**
     * Add support for an urgency level.
     */
    public void addUrgencySupport(UrgencyLevel urgencyLevel) {
        if (urgencySupport == null) {
            urgencySupport = new java.util.ArrayList<>();
        }
        if (!urgencySupport.contains(urgencyLevel)) {
            urgencySupport.add(urgencyLevel);
        }
    }

    /**
     * Remove support for an urgency level.
     */
    public void removeUrgencySupport(UrgencyLevel urgencyLevel) {
        if (urgencySupport != null) {
            urgencySupport.remove(urgencyLevel);
        }
    }

    /**
     * Add a qualification to the provider's qualifications list.
     */
    public void addQualification(String qualification) {
        if (qualifications == null) {
            qualifications = new java.util.ArrayList<>();
        }
        if (!qualifications.contains(qualification)) {
            qualifications.add(qualification);
        }
    }

    /**
     * Remove a qualification from the provider's qualifications list.
     */
    public void removeQualification(String qualification) {
        if (qualifications != null) {
            qualifications.remove(qualification);
        }
    }

    /**
     * Check if provider has a specific qualification.
     */
    public boolean hasQualification(String qualification) {
        return qualifications != null && qualifications.contains(qualification);
    }

    /**
     * Check if the provider can handle emergency cases.
     */
    public boolean canHandleEmergencies() {
        return supportsUrgencyLevel(UrgencyLevel.CRITICAL);
    }

    /**
     * Check if the provider profile is complete.
     */
    public boolean isProfileComplete() {
        return specialization != null && !specialization.trim().isEmpty() &&
                licenseNumber != null && !licenseNumber.trim().isEmpty() &&
                location != null && !location.trim().isEmpty() &&
                experienceYears != null && experienceYears > 0;
    }

    /**
     * Get the provider's full professional title.
     */
    public String getProfessionalTitle() {
        return "Dr. " + getName() + " - " + specialization;
    }
}

/**
 * JPA Converter for UrgencyLevel List to PostgreSQL urgency_level[] mapping.
 */
@Converter
class UrgencyLevelListConverter implements AttributeConverter<List<UrgencyLevel>, String> {

    private static final String DELIMITER = ",";

    @Override
    public String convertToDatabaseColumn(List<UrgencyLevel> urgencyLevels) {
        if (urgencyLevels == null || urgencyLevels.isEmpty()) {
            return null;
        }
        return urgencyLevels.stream()
                .map(UrgencyLevel::name)
                .reduce((a, b) -> a + DELIMITER + b)
                .orElse(null);
    }

    @Override
    public List<UrgencyLevel> convertToEntityAttribute(String string) {
        if (string == null || string.trim().isEmpty()) {
            return new java.util.ArrayList<>();
        }
        return java.util.Arrays.stream(string.split(DELIMITER))
                .map(UrgencyLevel::valueOf)
                .collect(java.util.stream.Collectors.toList());
    }
}