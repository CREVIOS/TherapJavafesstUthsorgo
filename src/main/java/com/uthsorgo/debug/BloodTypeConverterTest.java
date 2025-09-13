package com.uthsorgo.debug;

import com.uthsorgo.user.enums.BloodType;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Profile;

/**
 * Test class for BloodType conversion.
 * Only enabled in development profile to validate enum conversion.
 */
@Configuration
@Profile("development")
public class BloodTypeConverterTest {
    
    private static final Logger log = LoggerFactory.getLogger(BloodTypeConverterTest.class);

    @Bean
    public CommandLineRunner testBloodTypeConverter() {
        return args -> {
            log.info("Testing BloodType conversions...");
            
            // Test all blood type display values
            testConversion("A+", BloodType.A_POSITIVE);
            testConversion("A-", BloodType.A_NEGATIVE);
            testConversion("B+", BloodType.B_POSITIVE);
            testConversion("B-", BloodType.B_NEGATIVE);
            testConversion("AB+", BloodType.AB_POSITIVE);
            testConversion("AB-", BloodType.AB_NEGATIVE);
            testConversion("O+", BloodType.O_POSITIVE);
            testConversion("O-", BloodType.O_NEGATIVE);
            
            // Test enum names
            testConversion("B_POSITIVE", BloodType.B_POSITIVE);
            
            // Test null/empty handling
            testNullHandling(null);
            testNullHandling("");
            
            log.info("BloodType conversion tests completed");
        };
    }
    
    private void testConversion(String displayValue, BloodType expectedType) {
        try {
            BloodType converted = BloodType.fromDisplayName(displayValue);
            boolean success = converted == expectedType;
            log.info("Converting '{}' to enum: {} - {}", 
                    displayValue, converted, success ? "SUCCESS" : "FAILED");
        } catch (Exception e) {
            log.error("Error converting '{}': {}", displayValue, e.getMessage());
        }
    }
    
    private void testNullHandling(String value) {
        try {
            BloodType converted = BloodType.fromDisplayName(value);
            log.info("Converting null/empty value: {} - {}", 
                    value, converted == null ? "SUCCESS (null)" : "FAILED (not null)");
        } catch (Exception e) {
            log.error("Error handling null/empty value '{}': {}", value, e.getMessage());
        }
    }
}
