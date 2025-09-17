package com.uthsorgo;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.cache.annotation.EnableCaching;
import org.springframework.scheduling.annotation.EnableAsync;
import org.springframework.transaction.annotation.EnableTransactionManagement;
import org.springframework.data.jpa.repository.config.EnableJpaAuditing;

/**
 * Main Spring Boot application class for Uthsorgo Healthcare Backend.
 * 
 * This application provides a comprehensive healthcare management system
 * with features including:
 * - User management (Patients, Providers, Admins)
 * - Diagnostic assessments
 * - Health plans and monitoring
 * - Appointment scheduling
 * - Medication management
 * - Real-time notifications
 * 
 * Built with Spring Boot 3.x, Spring Security 6, and modern Java features.
 * 
 * @author Uthsorgo Team
 * @version 1.0.0
 */
@SpringBootApplication
@EnableTransactionManagement
@EnableCaching
@EnableAsync
@EnableJpaAuditing
public class UthsorgoApplication {

    public static void main(String[] args) {
        SpringApplication.run(UthsorgoApplication.class, args);
    }
}
