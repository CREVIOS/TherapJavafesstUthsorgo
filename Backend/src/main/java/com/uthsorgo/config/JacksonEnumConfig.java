package com.uthsorgo.config;

import com.fasterxml.jackson.core.JsonParser;
import com.fasterxml.jackson.databind.DeserializationContext;
import com.fasterxml.jackson.databind.JsonDeserializer;
import com.fasterxml.jackson.databind.Module;
import com.fasterxml.jackson.databind.module.SimpleModule;
import com.uthsorgo.user.enums.BloodType;
import lombok.extern.slf4j.Slf4j;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.io.IOException;

/**
 * Jackson configuration for custom enum handling.
 * 
 * Provides deserializers for handling enums with special display formats,
 * particularly for processing JSON data from external sources like Supabase.
 * 
 * @author Uthsorgo Team
 */
@Configuration
@Slf4j
public class JacksonEnumConfig {

    /**
     * Creates a Jackson module with custom deserializers for enums.
     */
    @Bean
    public Module customEnumModule() {
        SimpleModule module = new SimpleModule("EnumModule");
        module.addDeserializer(BloodType.class, new BloodTypeDeserializer());
        return module;
    }

    /**
     * Custom deserializer for BloodType enum that handles display values.
     */
    static class BloodTypeDeserializer extends JsonDeserializer<BloodType> {
        @Override
        public BloodType deserialize(JsonParser p, DeserializationContext ctxt) throws IOException {
            String value = p.getValueAsString();
            if (value == null || value.isEmpty()) {
                return null;
            }

            try {
                // First try standard enum name
                return BloodType.valueOf(value);
            } catch (IllegalArgumentException e) {
                try {
                    // Then try display name conversion
                    return BloodType.fromDisplayName(value);
                } catch (IllegalArgumentException ex) {
                    log.warn("Failed to deserialize BloodType value: {}", value);
                    return null;
                }
            }
        }
    }
}
