package com.uthsorgo.json;

import com.fasterxml.jackson.core.JsonParser;
import com.fasterxml.jackson.databind.DeserializationContext;
import com.fasterxml.jackson.databind.JsonDeserializer;
import com.uthsorgo.entity.enums.ConsultationType;

import java.io.IOException;

public class ConsultationTypeDeserializer extends JsonDeserializer<ConsultationType> {
    @Override
    public ConsultationType deserialize(JsonParser p, DeserializationContext ctxt) throws IOException {
        String text = p.getValueAsString();
        if (text == null || text.isBlank())
            return null;
        try {
            return ConsultationType.fromString(text);
        } catch (Exception ex) {
            // Re-throw as Jackson-friendly exception with message
            throw ctxt.weirdStringException(text, ConsultationType.class,
                    "Not a valid ConsultationType value");
        }
    }
}
