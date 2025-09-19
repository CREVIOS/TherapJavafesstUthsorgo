package com.uthsorgo.controller;

import com.uthsorgo.user.enums.UserRole;
import com.uthsorgo.user.service.UserService;
import com.uthsorgo.service.AppointmentService;
import com.uthsorgo.service.EmergencyAlertService;
import com.uthsorgo.service.NotificationService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.HashMap;
import java.util.Map;

/**
 * REST Controller for Admin Dashboard operations.
 * 
 * This controller provides comprehensive dashboard data for administrators including:
 * - User statistics and metrics
 * - System health information
 * - Emergency alerts summary
 * - Appointment statistics
 * - Recent activity data
 * 
 * Security: All endpoints require ADMIN role.
 * 
 * @author Uthsorgo Team
 */
@RestController
@RequestMapping("/admin/dashboard")
@RequiredArgsConstructor
@Slf4j
@Tag(name = "Admin Dashboard", description = "APIs for admin dashboard data and metrics")
@SecurityRequirement(name = "Bearer Authentication")
public class AdminDashboardController {

    private final UserService userService;
    private final AppointmentService appointmentService;
    private final EmergencyAlertService emergencyAlertService;
    private final NotificationService notificationService;

    @Operation(summary = "Get dashboard metrics", description = "Retrieves comprehensive dashboard metrics for admin overview")
    @ApiResponses(value = {
        @ApiResponse(responseCode = "200", description = "Dashboard metrics retrieved successfully"),
        @ApiResponse(responseCode = "403", description = "Access denied - Admin role required")
    })
    @GetMapping("/metrics")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Map<String, Object>> getDashboardMetrics() {
        log.debug("Getting admin dashboard metrics");

        try {
            // User statistics
            long totalUsers = userService.getTotalUserCount();
            long activeUsers = userService.getTotalActiveUserCount();
            long totalPatients = userService.getUserCountByRole(UserRole.PATIENT);
            long totalProviders = userService.getUserCountByRole(UserRole.PROVIDER);
            long totalAdmins = userService.getUserCountByRole(UserRole.ADMIN);

            // Today's appointments
            long todayAppointments = appointmentService.getAppointmentCountForDate(LocalDate.now());
            long activeAppointments = appointmentService.getActiveAppointmentCount();

            // Emergency alerts
            long activeEmergencyAlerts = emergencyAlertService.getActiveEmergencyAlertCount();
            long todayEmergencyAlerts = emergencyAlertService.getEmergencyAlertCountForDate(LocalDate.now());

            // System health (mock data for now - can be enhanced with actual system metrics)
            Map<String, Object> systemHealth = new HashMap<>();
            systemHealth.put("status", "HEALTHY");
            systemHealth.put("uptime", "99.9%");
            systemHealth.put("responseTime", 120);

            // Recent activity
            long recentRegistrations = userService.getRecentUserCount(7); // Last 7 days
            long recentNotifications = notificationService.getNotificationCountForDate(LocalDate.now());

            Map<String, Object> metrics = new HashMap<>();
            metrics.put("totalUsers", totalUsers);
            metrics.put("activeUsers", activeUsers);
            metrics.put("totalPatients", totalPatients);
            metrics.put("totalProviders", totalProviders);
            metrics.put("totalAdmins", totalAdmins);
            metrics.put("activeAppointments", activeAppointments);
            metrics.put("todayAppointments", todayAppointments);
            metrics.put("emergencyAlerts", activeEmergencyAlerts);
            metrics.put("todayEmergencyAlerts", todayEmergencyAlerts);
            metrics.put("systemHealth", systemHealth);
            metrics.put("recentRegistrations", recentRegistrations);
            metrics.put("recentNotifications", recentNotifications);

            return ResponseEntity.ok(metrics);

        } catch (Exception e) {
            log.error("Error getting dashboard metrics", e);
            return ResponseEntity.internalServerError().build();
        }
    }

    @Operation(summary = "Get user statistics", description = "Retrieves detailed user statistics for admin dashboard")
    @ApiResponses(value = {
        @ApiResponse(responseCode = "200", description = "User statistics retrieved successfully"),
        @ApiResponse(responseCode = "403", description = "Access denied - Admin role required")
    })
    @GetMapping("/user-stats")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Map<String, Object>> getUserStatistics() {
        log.debug("Getting user statistics for admin dashboard");

        try {
            long totalUsers = userService.getTotalUserCount();
            long activeUsers = userService.getTotalActiveUserCount();
            long inactiveUsers = totalUsers - activeUsers;
            long totalPatients = userService.getUserCountByRole(UserRole.PATIENT);
            long totalProviders = userService.getUserCountByRole(UserRole.PROVIDER);
            long totalAdmins = userService.getUserCountByRole(UserRole.ADMIN);

            // Recent registrations (last 30 days)
            long recentRegistrations = userService.getRecentUserCount(30);
            long recentPatients = userService.getRecentUserCountByRole(UserRole.PATIENT, 30);
            long recentProviders = userService.getRecentUserCountByRole(UserRole.PROVIDER, 30);

            Map<String, Object> stats = new HashMap<>();
            stats.put("totalUsers", totalUsers);
            stats.put("activeUsers", activeUsers);
            stats.put("inactiveUsers", inactiveUsers);
            stats.put("totalPatients", totalPatients);
            stats.put("totalProviders", totalProviders);
            stats.put("totalAdmins", totalAdmins);
            stats.put("recentRegistrations", recentRegistrations);
            stats.put("recentPatients", recentPatients);
            stats.put("recentProviders", recentProviders);

            return ResponseEntity.ok(stats);

        } catch (Exception e) {
            log.error("Error getting user statistics", e);
            return ResponseEntity.internalServerError().build();
        }
    }

    @Operation(summary = "Get appointment statistics", description = "Retrieves appointment statistics for admin dashboard")
    @ApiResponses(value = {
        @ApiResponse(responseCode = "200", description = "Appointment statistics retrieved successfully"),
        @ApiResponse(responseCode = "403", description = "Access denied - Admin role required")
    })
    @GetMapping("/appointment-stats")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Map<String, Object>> getAppointmentStatistics() {
        log.debug("Getting appointment statistics for admin dashboard");

        try {
            long totalAppointments = appointmentService.getTotalAppointmentCount();
            long todayAppointments = appointmentService.getAppointmentCountForDate(LocalDate.now());
            long activeAppointments = appointmentService.getActiveAppointmentCount();
            long completedAppointments = appointmentService.getCompletedAppointmentCount();
            long cancelledAppointments = appointmentService.getCancelledAppointmentCount();

            // This week's appointments
            LocalDate weekStart = LocalDate.now().minusDays(LocalDate.now().getDayOfWeek().getValue() - 1);
            long weekAppointments = appointmentService.getAppointmentCountForDateRange(weekStart, LocalDate.now());

            Map<String, Object> stats = new HashMap<>();
            stats.put("totalAppointments", totalAppointments);
            stats.put("todayAppointments", todayAppointments);
            stats.put("activeAppointments", activeAppointments);
            stats.put("completedAppointments", completedAppointments);
            stats.put("cancelledAppointments", cancelledAppointments);
            stats.put("weekAppointments", weekAppointments);

            return ResponseEntity.ok(stats);

        } catch (Exception e) {
            log.error("Error getting appointment statistics", e);
            return ResponseEntity.internalServerError().build();
        }
    }

    @Operation(summary = "Get emergency alerts summary", description = "Retrieves emergency alerts summary for admin dashboard")
    @ApiResponses(value = {
        @ApiResponse(responseCode = "200", description = "Emergency alerts summary retrieved successfully"),
        @ApiResponse(responseCode = "403", description = "Access denied - Admin role required")
    })
    @GetMapping("/emergency-alerts")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Map<String, Object>> getEmergencyAlertsSummary() {
        log.debug("Getting emergency alerts summary for admin dashboard");

        try {
            long activeAlerts = emergencyAlertService.getActiveEmergencyAlertCount();
            long todayAlerts = emergencyAlertService.getEmergencyAlertCountForDate(LocalDate.now());
            long criticalAlerts = emergencyAlertService.getCriticalEmergencyAlertCount();
            long resolvedToday = emergencyAlertService.getResolvedEmergencyAlertCountForDate(LocalDate.now());

            Map<String, Object> summary = new HashMap<>();
            summary.put("activeAlerts", activeAlerts);
            summary.put("todayAlerts", todayAlerts);
            summary.put("criticalAlerts", criticalAlerts);
            summary.put("resolvedToday", resolvedToday);

            return ResponseEntity.ok(summary);

        } catch (Exception e) {
            log.error("Error getting emergency alerts summary", e);
            return ResponseEntity.internalServerError().build();
        }
    }

    @Operation(summary = "Get system health", description = "Retrieves system health information for admin dashboard")
    @ApiResponses(value = {
        @ApiResponse(responseCode = "200", description = "System health information retrieved successfully"),
        @ApiResponse(responseCode = "403", description = "Access denied - Admin role required")
    })
    @GetMapping("/system-health")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Map<String, Object>> getSystemHealth() {
        log.debug("Getting system health information for admin dashboard");

        try {
            // This is a simplified version - in production, you'd want to integrate with
            // actual system monitoring tools like Micrometer, Prometheus, etc.
            Map<String, Object> health = new HashMap<>();
            health.put("status", "HEALTHY");
            health.put("uptime", "99.9%");
            health.put("responseTime", 120);
            health.put("databaseStatus", "CONNECTED");
            health.put("lastHealthCheck", LocalDateTime.now());
            health.put("activeConnections", 5);
            health.put("memoryUsage", "45%");
            health.put("cpuUsage", "12%");

            return ResponseEntity.ok(health);

        } catch (Exception e) {
            log.error("Error getting system health", e);
            return ResponseEntity.internalServerError().build();
        }
    }
}
