package com.uthsorgo.user;

import com.uthsorgo.user.enums.UserRole;
import jakarta.persistence.*;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.EqualsAndHashCode;
import lombok.NoArgsConstructor;
import lombok.experimental.SuperBuilder;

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

    @Size(max = 255, message = "Location must not exceed 255 characters")
    @Column(name = "location", length = 255)
    private String location;

    @Positive(message = "Experience years must be positive")
    @Column(name = "experience_years")
    private Integer experienceYears;

    @Column(name = "is_verified", nullable = false)
    @Builder.Default
    private Boolean isVerified = false;

    @Column(name = "bio", columnDefinition = "TEXT")
    private String bio;

    @Column(name = "source_url", columnDefinition = "TEXT")
    private String sourceUrl;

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
        this.isVerified = false;
    }

    /**
     * Verify the provider's credentials.
     */
    public void verify() {
        this.isVerified = true;
    }

    /**
     * Revoke the provider's verification.
     */
    public void revokeVerification() {
        this.isVerified = false;
    }

    /**
     * Check if provider is verified.
     */
    public boolean isVerified() {
        return Boolean.TRUE.equals(isVerified);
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