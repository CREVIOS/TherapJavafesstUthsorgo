package com.uthsorgo.config;

import org.springframework.context.annotation.Configuration;

/**
 * Database configuration.
 * Using default Spring Boot DataSource configuration without timezone modifications
 * to ensure LocalTime values are handled exactly as stored in database.
 */
@Configuration
public class DatabaseConfig {
    // Using Spring Boot auto-configuration for DataSource
    // No custom timezone handling to prevent time conversions
}