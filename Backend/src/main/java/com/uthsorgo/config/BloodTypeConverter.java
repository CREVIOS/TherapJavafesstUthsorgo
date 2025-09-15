package com.uthsorgo.config;

import com.uthsorgo.user.enums.BloodType;
import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;

/**
 * JPA AttributeConverter for BloodType enum.
 * Handles converting between database enum values (e.g., "B+") and Java enum constants (e.g., B_POSITIVE).
 * Database expects display names like 'A+', 'B+', 'O-', etc.
 */
@Converter
public class BloodTypeConverter implements AttributeConverter<BloodType, String> {

    @Override
    public String convertToDatabaseColumn(BloodType attribute) {
        if (attribute == null) {
            return null;
        }
        return attribute.getDisplayName();
    }

    @Override
    public BloodType convertToEntityAttribute(String dbData) {
        if (dbData == null || dbData.isEmpty()) {
            return null;
        }
        try {
            return BloodType.fromDisplayName(dbData);
        } catch (IllegalArgumentException e) {
            // Try to convert from enum constant name if display name fails (backward compatibility)
            try {
                return BloodType.valueOf(dbData);
            } catch (IllegalArgumentException e2) {
                // Log the error but return null to avoid breaking the application
                System.err.println("Error converting blood type: " + dbData + " - " + e2.getMessage());
                return null;
            }
        }
    }
}
