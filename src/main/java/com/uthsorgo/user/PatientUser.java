package com.uthsorgo.user;

import com.uthsorgo.user.enums.UserRole;
import jakarta.persistence.*;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.EqualsAndHashCode;
import lombok.NoArgsConstructor;
import lombok.experimental.SuperBuilder;
import org.hibernate.annotations.Type;

import java.time.LocalDate;
import java.util.List;

/**
 * Patient User entity extending the base User class.
 * 
 * This entity maps to the 'patient_users' table and contains
 * patient-specific information including:
 * - Medical history and health profile
 * - Emergency contact information
 * - Personal demographics
 * - Allergies and blood type
 * 
 * @author Uthsorgo Team
 */
@Entity
@Table(name = "patient_users")
@PrimaryKeyJoinColumn(name = "user_id")
@DiscriminatorValue("PATIENT")
@Data
@EqualsAndHashCode(callSuper = true)
@NoArgsConstructor
@AllArgsConstructor
@SuperBuilder
public class PatientUser extends User {

    @Size(max = 255, message = "Emergency contact must not exceed 255 characters")
    @Column(name = "emergency_contact", length = 255)
    private String emergencyContact;

    @Column(name = "health_profile", columnDefinition = "TEXT")
    private String healthProfile;

    @Column(name = "date_of_birth")
    private LocalDate dateOfBirth;

    @Size(max = 10, message = "Gender must not exceed 10 characters")
    @Column(name = "gender", length = 10)
    private String gender;

    @Size(max = 5, message = "Blood type must not exceed 5 characters")
    @Column(name = "blood_type", length = 5)
    private String bloodType;

    @Column(name = "allergies", columnDefinition = "TEXT[]")
    @Convert(converter = StringListConverter.class)
    private List<String> allergies;

    @Column(name = "medical_history", columnDefinition = "TEXT")
    private String medicalHistory;

    /**
     * Constructor for creating a new patient user.
     */
    public PatientUser(String email, String name, String phone, String emergencyContact,
            LocalDate dateOfBirth, String gender, String bloodType) {
        super();
        setEmail(email);
        setName(name);
        setPhone(phone);
        setRole(UserRole.PATIENT);
        this.emergencyContact = emergencyContact;
        this.dateOfBirth = dateOfBirth;
        this.gender = gender;
        this.bloodType = bloodType;
    }

    /**
     * Calculate patient's age based on date of birth.
     */
    public Integer getAge() {
        if (dateOfBirth == null) {
            return null;
        }
        return LocalDate.now().getYear() - dateOfBirth.getYear();
    }

    /**
     * Check if patient has any allergies.
     */
    public boolean hasAllergies() {
        return allergies != null && !allergies.isEmpty();
    }

    /**
     * Check if patient is allergic to a specific substance.
     */
    public boolean isAllergicTo(String substance) {
        if (allergies == null || substance == null) {
            return false;
        }
        return allergies.stream()
                .anyMatch(allergy -> allergy.toLowerCase().contains(substance.toLowerCase()));
    }

    /**
     * Add an allergy to the patient's allergy list.
     */
    public void addAllergy(String allergy) {
        if (allergies == null) {
            allergies = new java.util.ArrayList<>();
        }
        if (!allergies.contains(allergy)) {
            allergies.add(allergy);
        }
    }

    /**
     * Remove an allergy from the patient's allergy list.
     */
    public void removeAllergy(String allergy) {
        if (allergies != null) {
            allergies.remove(allergy);
        }
    }

    /**
     * Check if the patient profile is complete.
     */
    public boolean isProfileComplete() {
        return dateOfBirth != null &&
                gender != null &&
                !gender.trim().isEmpty() &&
                emergencyContact != null &&
                !emergencyContact.trim().isEmpty();
    }
}

/**
 * JPA Converter for String List to PostgreSQL TEXT[] mapping.
 */
@Converter
class StringListConverter implements AttributeConverter<List<String>, String> {

    private static final String DELIMITER = ",";

    @Override
    public String convertToDatabaseColumn(List<String> stringList) {
        if (stringList == null || stringList.isEmpty()) {
            return null;
        }
        return String.join(DELIMITER, stringList);
    }

    @Override
    public List<String> convertToEntityAttribute(String string) {
        if (string == null || string.trim().isEmpty()) {
            return new java.util.ArrayList<>();
        }
        return java.util.Arrays.asList(string.split(DELIMITER));
    }
}