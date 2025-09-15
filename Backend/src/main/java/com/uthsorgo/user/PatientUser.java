package com.uthsorgo.user;

import com.uthsorgo.user.enums.UserRole;
import com.uthsorgo.user.enums.Gender;
import com.uthsorgo.user.enums.BloodType;
import jakarta.persistence.*;
import jakarta.validation.constraints.Size;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.EqualsAndHashCode;
import lombok.NoArgsConstructor;
import lombok.experimental.SuperBuilder;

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
@org.hibernate.annotations.DynamicUpdate
@Data
@EqualsAndHashCode(callSuper = true)
@NoArgsConstructor
@AllArgsConstructor
@SuperBuilder
public class PatientUser extends User {

    @Column(name = "date_of_birth")
    private LocalDate dateOfBirth;

    @Column(name = "gender")
    @org.hibernate.annotations.Type(com.uthsorgo.config.PostgreSQLGenderType.class)
    private Gender gender;

    @Column(name = "blood_type")
    @org.hibernate.annotations.Type(com.uthsorgo.config.PostgreSQLBloodTypeType.class)
    private BloodType bloodType;

    @Column(name = "allergies", columnDefinition = "TEXT[]")
    @JdbcTypeCode(SqlTypes.ARRAY)
    private List<String> allergies;

    @Column(name = "emergency_contact")
    @org.hibernate.annotations.Type(com.uthsorgo.config.PostgreSQLJSONBType.class)
    private String emergencyContact;
    
    @Column(name = "medical_history")
    @org.hibernate.annotations.Type(com.uthsorgo.config.PostgreSQLJSONBType.class)
    private String medicalHistory;
    
    @Column(name = "height")
    private Integer height;
    
    @Column(name = "weight")
    private Integer weight;
    
    @Column(name = "occupation")
    private String occupation;
    
    @Column(name = "marital_status")
    private String maritalStatus;
    
    @Column(name = "address", columnDefinition = "TEXT")
    private String address;

    /**
     * Constructor for creating a new patient user.
     */
    public PatientUser(String email, String name, String phone, String emergencyContact,
            LocalDate dateOfBirth, Gender gender, BloodType bloodType) {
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
                emergencyContact != null &&
                !emergencyContact.trim().isEmpty();
    }
}

/**
 * JPA Converter for String List to PostgreSQL TEXT[] mapping.
 * This converter handles the conversion between Java List<String> and PostgreSQL TEXT[] arrays.
 */
@Converter
class StringListConverter implements AttributeConverter<List<String>, String> {

    @Override
    public String convertToDatabaseColumn(List<String> stringList) {
        if (stringList == null || stringList.isEmpty()) {
            return null;
        }
        // Convert to PostgreSQL array format: {"item1","item2","item3"}
        StringBuilder sb = new StringBuilder();
        sb.append("{");
        for (int i = 0; i < stringList.size(); i++) {
            if (i > 0) {
                sb.append(",");
            }
            // Escape any double quotes in the string and wrap in quotes
            String escaped = stringList.get(i).replace("\"", "\\\"");
            sb.append("\"").append(escaped).append("\"");
        }
        sb.append("}");
        return sb.toString();
    }

    @Override
    public List<String> convertToEntityAttribute(String string) {
        if (string == null || string.trim().isEmpty()) {
            return new java.util.ArrayList<>();
        }
        
        // Handle PostgreSQL array format: {"item1","item2","item3"}
        if (string.startsWith("{") && string.endsWith("}")) {
            String content = string.substring(1, string.length() - 1);
            if (content.trim().isEmpty()) {
                return new java.util.ArrayList<>();
            }
            
            java.util.List<String> result = new java.util.ArrayList<>();
            // Simple parsing - split by comma but respect quoted strings
            boolean inQuotes = false;
            StringBuilder current = new StringBuilder();
            
            for (int i = 0; i < content.length(); i++) {
                char c = content.charAt(i);
                if (c == '"' && (i == 0 || content.charAt(i-1) != '\\')) {
                    inQuotes = !inQuotes;
                } else if (c == ',' && !inQuotes) {
                    String item = current.toString().trim();
                    if (!item.isEmpty()) {
                        // Remove surrounding quotes and unescape
                        if (item.startsWith("\"") && item.endsWith("\"")) {
                            item = item.substring(1, item.length() - 1);
                        }
                        item = item.replace("\\\"", "\"");
                        result.add(item);
                    }
                    current = new StringBuilder();
                } else {
                    current.append(c);
                }
            }
            
            // Add the last item
            String item = current.toString().trim();
            if (!item.isEmpty()) {
                if (item.startsWith("\"") && item.endsWith("\"")) {
                    item = item.substring(1, item.length() - 1);
                }
                item = item.replace("\\\"", "\"");
                result.add(item);
            }
            
            return result;
        } else {
            // Fallback to comma-separated parsing for backward compatibility
            return java.util.Arrays.asList(string.split(","));
        }
    }
}