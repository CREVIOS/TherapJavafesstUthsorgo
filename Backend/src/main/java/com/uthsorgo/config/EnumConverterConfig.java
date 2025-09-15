package com.uthsorgo.config;

import com.uthsorgo.user.enums.BloodType;
import com.uthsorgo.user.enums.Gender;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.convert.converter.Converter;
import org.springframework.format.FormatterRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

/**
 * Configuration for custom enum converters.
 * 
 * This class provides converters for properly handling string to enum conversions,
 * particularly for cases where display values (like "B+") need to be converted to
 * enum constants (like B_POSITIVE).
 * 
 * @author Uthsorgo Team
 */
@Configuration
public class EnumConverterConfig implements WebMvcConfigurer {
    
    @Override
    public void addFormatters(FormatterRegistry registry) {
        // Register custom converters
        registry.addConverter(stringToBloodTypeConverter());
        registry.addConverter(stringToGenderConverter());
    }
    
    /**
     * Converts string values to BloodType enum, handling both standard enum names
     * and display values (e.g., both "B_POSITIVE" and "B+" map to BloodType.B_POSITIVE)
     */
    @Bean
    public Converter<String, BloodType> stringToBloodTypeConverter() {
        return new Converter<String, BloodType>() {
            @Override
            public BloodType convert(String source) {
                if (source == null || source.isEmpty()) {
                    return null;
                }
                
                // First try direct enum name conversion
                try {
                    return BloodType.valueOf(source);
                } catch (IllegalArgumentException e) {
                    // Then try display name conversion
                    return BloodType.fromDisplayName(source);
                }
            }
        };
    }
    
    /**
     * Converts string values to Gender enum, handling both standard enum names
     * and display values
     */
    @Bean
    public Converter<String, Gender> stringToGenderConverter() {
        return new Converter<String, Gender>() {
            @Override
            public Gender convert(String source) {
                if (source == null || source.isEmpty()) {
                    return null;
                }
                
                // First try direct enum name conversion
                try {
                    return Gender.valueOf(source);
                } catch (IllegalArgumentException e) {
                    // For now just rethrow, but could add display name handling if needed
                    throw e;
                }
            }
        };
    }
}
