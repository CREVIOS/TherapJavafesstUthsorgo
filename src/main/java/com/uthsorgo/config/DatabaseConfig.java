package com.uthsorgo.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.data.domain.AuditorAware;
import org.springframework.data.jpa.repository.config.EnableJpaAuditing;
import org.springframework.data.jpa.repository.config.EnableJpaRepositories;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.transaction.annotation.EnableTransactionManagement;

import java.util.Optional;
import java.util.UUID;

/**
 * Database configuration for JPA auditing and repository scanning.
 * 
 * This configuration provides:
 * - JPA repository scanning
 * - Audit awareness for tracking data changes
 * - Transaction management
 * 
 * @author Uthsorgo Team
 */
@Configuration
@EnableJpaRepositories(basePackages = "com.uthsorgo")
@EnableJpaAuditing(auditorAwareRef = "auditorProvider")
@EnableTransactionManagement
public class DatabaseConfig {


    /**
     * Auditor provider for JPA auditing.
     * Returns the current authenticated user ID for audit fields.
     */
    @Bean
    public AuditorAware<UUID> auditorProvider() {
        return new SpringSecurityAuditorAware();
    }

    /**
     * Spring Security auditor aware implementation.
     */
    public static class SpringSecurityAuditorAware implements AuditorAware<UUID> {
        @Override
        public Optional<UUID> getCurrentAuditor() {
            Authentication authentication = SecurityContextHolder.getContext().getAuthentication();

            if (authentication == null || !authentication.isAuthenticated() ||
                    "anonymousUser".equals(authentication.getPrincipal())) {
                return Optional.empty();
            }

            if (authentication.getPrincipal() instanceof com.uthsorgo.security.UserPrincipal userPrincipal) {
                return Optional.of(userPrincipal.getId());
            }

            return Optional.empty();
        }
    }
}
