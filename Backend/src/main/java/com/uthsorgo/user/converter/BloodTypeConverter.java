package com.uthsorgo.user.converter;

import com.uthsorgo.user.enums.BloodType;
import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;

import java.util.HashMap;
import java.util.Map;

@Converter(autoApply = true)
public class BloodTypeConverter implements AttributeConverter<BloodType, String> {

    private static final Map<String, BloodType> DISPLAY_TO_ENUM = new HashMap<>();

    static {
        for (BloodType type : BloodType.values()) {
            DISPLAY_TO_ENUM.put(type.getDisplayName(), type);
            DISPLAY_TO_ENUM.put(type.name(), type);
        }
    }

    @Override
    public String convertToDatabaseColumn(BloodType attribute) {
        if (attribute == null) {
            return null;
        }
        return attribute.getDisplayName();
    }

    @Override
    public BloodType convertToEntityAttribute(String dbData) {
        if (dbData == null || dbData.isBlank()) {
            return null;
        }
        BloodType found = DISPLAY_TO_ENUM.get(dbData);
        if (found != null) {
            return found;
        }
        // Fallback: try enum constant valueOf for legacy stored names
        try {
            return BloodType.valueOf(dbData);
        } catch (IllegalArgumentException ex) {
            // Unknown value in DB, better to surface as null than break reads
            return null;
        }
    }
}
