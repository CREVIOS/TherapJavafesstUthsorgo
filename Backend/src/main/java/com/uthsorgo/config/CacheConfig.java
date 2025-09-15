package com.uthsorgo.config;

import lombok.extern.slf4j.Slf4j;
import org.springframework.cache.CacheManager;
import org.springframework.cache.annotation.EnableCaching;
import org.springframework.cache.concurrent.ConcurrentMapCache;
import org.springframework.cache.support.SimpleCacheManager;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.util.Arrays;

/**
 * Cache configuration for the application.
 * 
 * This configuration sets up caching for:
 * - User profiles and authentication data
 * - Health plans and patient information
 * - Provider availability and specializations
 * - Frequently accessed reference data
 * 
 * @author Uthsorgo Team
 */
@Configuration
@EnableCaching
@Slf4j
public class CacheConfig {

    /**
     * Cache manager configuration with predefined caches.
     */
    @Bean
    public CacheManager cacheManager() {
        SimpleCacheManager cacheManager = new SimpleCacheManager();

        cacheManager.setCaches(Arrays.asList(
                // User-related caches
                new ConcurrentMapCache("users"),
                new ConcurrentMapCache("user-profiles"),
                new ConcurrentMapCache("user-roles"),

                // Healthcare-related caches
                new ConcurrentMapCache("health-plans"),
                new ConcurrentMapCache("patient-health-metrics"),
                new ConcurrentMapCache("provider-availability"),
                new ConcurrentMapCache("provider-specializations"),

                // Reference data caches
                new ConcurrentMapCache("medications"),
                new ConcurrentMapCache("diagnostic-types"),
                new ConcurrentMapCache("urgency-levels"),

                // Application configuration caches
                new ConcurrentMapCache("app-settings"),
                new ConcurrentMapCache("feature-flags")));

        log.info("Cache manager configured with {} caches", cacheManager.getCacheNames().size());
        return cacheManager;
    }
}

/**
 * Cache key generators and utilities.
 */
class CacheKeyGenerator {

    public static String userCacheKey(String userId) {
        return "user:" + userId;
    }

    public static String healthPlanCacheKey(String patientId) {
        return "health-plan:" + patientId;
    }

    public static String providerAvailabilityCacheKey(String providerId, String date) {
        return "provider-availability:" + providerId + ":" + date;
    }
}
