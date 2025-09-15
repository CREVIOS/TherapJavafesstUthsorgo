package com.uthsorgo.config;

import com.fasterxml.jackson.core.JsonGenerator;
import com.fasterxml.jackson.core.JsonParser;
import com.fasterxml.jackson.databind.DeserializationContext;
import com.fasterxml.jackson.databind.JsonDeserializer;
import com.fasterxml.jackson.databind.JsonSerializer;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.SerializerProvider;
import com.fasterxml.jackson.databind.module.SimpleModule;
import com.fasterxml.jackson.datatype.jsr310.JavaTimeModule;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Primary;
import org.springframework.http.converter.json.Jackson2ObjectMapperBuilder;

import java.io.IOException;
import java.time.LocalTime;
import java.time.format.DateTimeFormatter;

/**
 * Custom Jackson configuration to ensure LocalTime values are preserved exactly as they are
 * without any timezone conversion or adjustment.
 */
@Configuration
public class JacksonConfig {

    /**
     * Creates a custom ObjectMapper that handles LocalTime without timezone conversion.
     */
    @Bean
    @Primary
    public ObjectMapper objectMapper(Jackson2ObjectMapperBuilder builder) {
        ObjectMapper objectMapper = builder.createXmlMapper(false).build();
        
        // Register standard JavaTimeModule for other date/time types
        objectMapper.registerModule(new JavaTimeModule());
        
        // Create custom module for LocalTime handling
        SimpleModule localTimeModule = new SimpleModule();
        localTimeModule.addSerializer(LocalTime.class, new ExactLocalTimeSerializer());
        localTimeModule.addDeserializer(LocalTime.class, new ExactLocalTimeDeserializer());
        objectMapper.registerModule(localTimeModule);
        
        return objectMapper;
    }

    /**
     * Custom serializer for LocalTime that ensures no timezone conversion happens.
     * The time is serialized exactly as stored in the database.
     */
    static class ExactLocalTimeSerializer extends JsonSerializer<LocalTime> {
        private static final DateTimeFormatter TIME_FORMATTER = DateTimeFormatter.ofPattern("HH:mm:ss");

        @Override
        public void serialize(LocalTime value, JsonGenerator gen, SerializerProvider serializers) throws IOException {
            if (value == null) {
                gen.writeNull();
            } else {
                // Serialize time exactly as is without timezone consideration
                gen.writeString(TIME_FORMATTER.format(value));
            }
        }
    }

    /**
     * Custom deserializer for LocalTime that ensures no timezone conversion happens.
     * The time is deserialized exactly as provided.
     */
    static class ExactLocalTimeDeserializer extends JsonDeserializer<LocalTime> {
        private static final DateTimeFormatter TIME_FORMATTER_WITH_SECONDS = DateTimeFormatter.ofPattern("HH:mm:ss");
        private static final DateTimeFormatter TIME_FORMATTER_WITHOUT_SECONDS = DateTimeFormatter.ofPattern("HH:mm");

        @Override
        public LocalTime deserialize(JsonParser p, DeserializationContext ctxt) throws IOException {
            String timeStr = p.getText().trim();
            if (timeStr.isEmpty()) {
                return null;
            }

            // Handle different time formats
            try {
                // Try with seconds first
                return LocalTime.parse(timeStr, TIME_FORMATTER_WITH_SECONDS);
            } catch (Exception e1) {
                try {
                    // Try without seconds
                    return LocalTime.parse(timeStr, TIME_FORMATTER_WITHOUT_SECONDS);
                } catch (Exception e2) {
                    // Try ISO time format parsing as fallback
                    return LocalTime.parse(timeStr);
                }
            }
        }
    }
}