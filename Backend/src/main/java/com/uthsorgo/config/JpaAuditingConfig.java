package com.uthsorgo.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.data.jpa.repository.config.EnableJpaAuditing;

/**
 * JPA Auditing configuration.
 * Separated from main application class to allow exclusion in web layer tests.
 */
@Configuration
@EnableJpaAuditing
public class JpaAuditingConfig {
}