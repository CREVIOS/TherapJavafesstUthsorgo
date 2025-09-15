package com.uthsorgo.entity.enums;

import com.fasterxml.jackson.annotation.JsonCreator;
import com.fasterxml.jackson.annotation.JsonValue;

/**
 * Consultation type enumeration matching the PostgreSQL enum type.
 * 
 * @author Uthsorgo Team
 */
public enum ConsultationType {
    VIDEO,
    AUDIO,
    CHAT,
    EMERGENCY,
    TELEMEDICINE,
    IN_PERSON;

    /**
     * Tolerant parser that accepts variants like "IN-PERSON", "in_person", "in
     * person".
     */
    public static ConsultationType fromString(String value) {
        if (value == null)
            return null;
        String normalized = value.trim().toUpperCase()
                .replace('-', '_')
                .replace(' ', '_');
        return ConsultationType.valueOf(normalized);
    }

    @JsonCreator
    public static ConsultationType fromJson(String value) {
        return fromString(value);
    }

    @JsonValue
    public String toJson() {
        return this.name();
    }
}