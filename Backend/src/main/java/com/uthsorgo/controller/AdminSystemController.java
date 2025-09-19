package com.uthsorgo.controller;

import com.uthsorgo.entity.EmergencyAlert;
import com.uthsorgo.entity.Notification;
import com.uthsorgo.repository.EmergencyAlertRepository;
import com.uthsorgo.repository.NotificationRepository;
import com.uthsorgo.service.EmergencyAlertService;
import com.uthsorgo.service.NotificationService;
import com.uthsorgo.user.service.UserService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

/**
 * REST Controller for Admin System Management operations.
 * 
 * This controller provides system management data for administrators including:
 * - Emergency alerts management
 * - Notifications monitoring
 * - System health information
 * 
 * Security: All endpoints require ADMIN role.
 * 
 * @author Uthsorgo Team
 */
@RestController
@RequestMapping("/admin/system")
@RequiredArgsConstructor
@Slf4j
@Tag(name = "Admin System Management", description = "APIs for admin system management and monitoring")
@SecurityRequirement(name = "Bearer Authentication")
public class AdminSystemController {

    private final EmergencyAlertService emergencyAlertService;
    private final NotificationService notificationService;
    private final UserService userService;
    private final EmergencyAlertRepository emergencyAlertRepository;
    private final NotificationRepository notificationRepository;

    @Operation(summary = "Get emergency alerts", description = "Retrieves all emergency alerts with patient information for admin monitoring")
    @ApiResponses(value = {
        @ApiResponse(responseCode = "200", description = "Emergency alerts retrieved successfully"),
        @ApiResponse(responseCode = "403", description = "Access denied - Admin role required")
    })
    @GetMapping("/emergency-alerts")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<List<Map<String, Object>>> getEmergencyAlerts(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "50") int size,
            @RequestParam(defaultValue = "createdAt") String sortBy,
            @RequestParam(defaultValue = "desc") String sortDir) {
        
        log.debug("Getting emergency alerts for admin system page");
        
        try {
            Sort sort = sortDir.equalsIgnoreCase("desc") ? 
                Sort.by(sortBy).descending() : 
                Sort.by(sortBy).ascending();
            
            Pageable pageable = PageRequest.of(page, size, sort);
            Page<EmergencyAlert> alertsPage = emergencyAlertRepository.findAll(pageable);
            
            List<Map<String, Object>> alerts = alertsPage.getContent().stream()
                .map(alert -> {
                    Map<String, Object> alertData = new HashMap<>();
                    alertData.put("id", alert.getId().toString());
                    alertData.put("patient_id", alert.getPatient().getId().toString());
                    alertData.put("patient_name", alert.getPatient().getName());
                    alertData.put("alert_type", alert.getAlertType());
                    alertData.put("message", alert.getMessage());
                    alertData.put("severity", alert.getUrgencyLevel().toString());
                    alertData.put("status", alert.getIsResolved() ? "RESOLVED" : "ACTIVE");
                    alertData.put("created_at", alert.getCreatedAt().toString());
                    alertData.put("resolved_at", alert.getResolvedAt() != null ? alert.getResolvedAt().toString() : null);
                    alertData.put("resolved_by", alert.getResolvedBy());
                    alertData.put("trigger_data", alert.getAlertData());
                    alertData.put("severity_level", alert.getSeverityLevel());
                    return alertData;
                })
                .collect(Collectors.toList());
            
            return ResponseEntity.ok(alerts);
            
        } catch (Exception e) {
            log.error("Error getting emergency alerts", e);
            return ResponseEntity.internalServerError().build();
        }
    }

    @Operation(summary = "Get notifications", description = "Retrieves all notifications with recipient information for admin monitoring")
    @ApiResponses(value = {
        @ApiResponse(responseCode = "200", description = "Notifications retrieved successfully"),
        @ApiResponse(responseCode = "403", description = "Access denied - Admin role required")
    })
    @GetMapping("/notifications")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<List<Map<String, Object>>> getNotifications(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "50") int size,
            @RequestParam(defaultValue = "createdAt") String sortBy,
            @RequestParam(defaultValue = "desc") String sortDir) {
        
        log.debug("Getting notifications for admin system page");
        
        try {
            Sort sort = sortDir.equalsIgnoreCase("desc") ? 
                Sort.by(sortBy).descending() : 
                Sort.by(sortBy).ascending();
            
            Pageable pageable = PageRequest.of(page, size, sort);
            Page<Notification> notificationsPage = notificationRepository.findAll(pageable);
            
            List<Map<String, Object>> notifications = notificationsPage.getContent().stream()
                .map(notification -> {
                    Map<String, Object> notificationData = new HashMap<>();
                    notificationData.put("id", notification.getId().toString());
                    notificationData.put("recipient_id", notification.getUser().getId().toString());
                    notificationData.put("recipient_name", notification.getUser().getName());
                    notificationData.put("message", notification.getMessage());
                    notificationData.put("title", notification.getTitle());
                    notificationData.put("type", notification.getType());
                    notificationData.put("urgency", getUrgencyFromPriority(notification.getPriority()));
                    notificationData.put("is_read", notification.getIsRead());
                    notificationData.put("sent_at", notification.getCreatedAt().toString());
                    notificationData.put("read_at", notification.getReadAt() != null ? notification.getReadAt().toString() : null);
                    notificationData.put("channel", notification.getChannel());
                    notificationData.put("delivery_status", notification.getDeliveryStatus());
                    notificationData.put("reference_id", notification.getReferenceId());
                    notificationData.put("reference_type", notification.getReferenceType());
                    notificationData.put("metadata", notification.getMetadata());
                    return notificationData;
                })
                .collect(Collectors.toList());
            
            return ResponseEntity.ok(notifications);
            
        } catch (Exception e) {
            log.error("Error getting notifications", e);
            return ResponseEntity.internalServerError().build();
        }
    }

    @Operation(summary = "Get system health", description = "Retrieves comprehensive system health information for admin monitoring")
    @ApiResponses(value = {
        @ApiResponse(responseCode = "200", description = "System health information retrieved successfully"),
        @ApiResponse(responseCode = "403", description = "Access denied - Admin role required")
    })
    @GetMapping("/health")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Map<String, Object>> getSystemHealth() {
        log.debug("Getting system health information for admin system page");
        
        try {
            // Get basic metrics
            long totalUsers = userService.getTotalUserCount();
            long activeUsers = userService.getTotalActiveUserCount();
            long activeAlerts = emergencyAlertService.getActiveEmergencyAlertCount();
            long unreadNotifications = notificationRepository.countByIsReadFalse();
            
            // Calculate system health status
            String status = "HEALTHY";
            if (activeAlerts > 10) {
                status = "WARNING";
            }
            if (activeAlerts > 25) {
                status = "CRITICAL";
            }
            
            // Mock system metrics (in production, integrate with actual monitoring)
            Map<String, Object> health = new HashMap<>();
            health.put("status", status);
            health.put("uptime", "99.9%");
            health.put("response_time", 120);
            health.put("active_users", activeUsers);
            health.put("total_users", totalUsers);
            health.put("database_connections", 5);
            health.put("memory_usage", 45);
            health.put("cpu_usage", 12);
            health.put("active_alerts", activeAlerts);
            health.put("unread_notifications", unreadNotifications);
            health.put("last_health_check", LocalDateTime.now().toString());
            
            return ResponseEntity.ok(health);
            
        } catch (Exception e) {
            log.error("Error getting system health", e);
            return ResponseEntity.internalServerError().build();
        }
    }

    @Operation(summary = "Resolve emergency alert", description = "Marks an emergency alert as resolved")
    @ApiResponses(value = {
        @ApiResponse(responseCode = "200", description = "Emergency alert resolved successfully"),
        @ApiResponse(responseCode = "404", description = "Emergency alert not found"),
        @ApiResponse(responseCode = "403", description = "Access denied - Admin role required")
    })
    @PostMapping("/emergency-alerts/{alertId}/resolve")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Map<String, Object>> resolveEmergencyAlert(
            @PathVariable UUID alertId,
            @RequestParam String resolvedBy) {
        
        log.debug("Resolving emergency alert: {} by {}", alertId, resolvedBy);
        
        try {
            emergencyAlertService.resolveAlert(alertId, resolvedBy);
            
            Map<String, Object> response = new HashMap<>();
            response.put("success", true);
            response.put("message", "Emergency alert resolved successfully");
            response.put("alert_id", alertId);
            response.put("resolved_by", resolvedBy);
            response.put("resolved_at", LocalDateTime.now().toString());
            
            return ResponseEntity.ok(response);
            
        } catch (Exception e) {
            log.error("Error resolving emergency alert: {}", alertId, e);
            Map<String, Object> errorResponse = new HashMap<>();
            errorResponse.put("success", false);
            errorResponse.put("message", "Failed to resolve emergency alert: " + e.getMessage());
            return ResponseEntity.internalServerError().body(errorResponse);
        }
    }

    @Operation(summary = "Mark notification as read", description = "Marks a notification as read")
    @ApiResponses(value = {
        @ApiResponse(responseCode = "200", description = "Notification marked as read successfully"),
        @ApiResponse(responseCode = "404", description = "Notification not found"),
        @ApiResponse(responseCode = "403", description = "Access denied - Admin role required")
    })
    @PostMapping("/notifications/{notificationId}/read")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Map<String, Object>> markNotificationAsRead(@PathVariable UUID notificationId) {
        
        log.debug("Marking notification as read: {}", notificationId);
        
        try {
            notificationService.markAsRead(notificationId);
            
            Map<String, Object> response = new HashMap<>();
            response.put("success", true);
            response.put("message", "Notification marked as read successfully");
            response.put("notification_id", notificationId);
            response.put("read_at", LocalDateTime.now().toString());
            
            return ResponseEntity.ok(response);
            
        } catch (Exception e) {
            log.error("Error marking notification as read: {}", notificationId, e);
            Map<String, Object> errorResponse = new HashMap<>();
            errorResponse.put("success", false);
            errorResponse.put("message", "Failed to mark notification as read: " + e.getMessage());
            return ResponseEntity.internalServerError().body(errorResponse);
        }
    }

    @Operation(summary = "Get system statistics", description = "Retrieves comprehensive system statistics for admin dashboard")
    @ApiResponses(value = {
        @ApiResponse(responseCode = "200", description = "System statistics retrieved successfully"),
        @ApiResponse(responseCode = "403", description = "Access denied - Admin role required")
    })
    @GetMapping("/statistics")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Map<String, Object>> getSystemStatistics() {
        log.debug("Getting system statistics for admin system page");
        
        try {
            Map<String, Object> stats = new HashMap<>();
            
            // User statistics
            stats.put("total_users", userService.getTotalUserCount());
            stats.put("active_users", userService.getTotalActiveUserCount());
            
            // Alert statistics
            stats.put("active_alerts", emergencyAlertService.getActiveEmergencyAlertCount());
            stats.put("critical_alerts", emergencyAlertService.getCriticalEmergencyAlertCount());
            stats.put("today_alerts", emergencyAlertService.getEmergencyAlertCountForDate(java.time.LocalDate.now()));
            
            // Notification statistics
            stats.put("total_notifications", notificationRepository.count());
            stats.put("unread_notifications", notificationRepository.countByIsReadFalse());
            stats.put("today_notifications", notificationService.getNotificationCountForDate(java.time.LocalDate.now()));
            
            return ResponseEntity.ok(stats);
            
        } catch (Exception e) {
            log.error("Error getting system statistics", e);
            return ResponseEntity.internalServerError().build();
        }
    }

    /**
     * Helper method to convert priority to urgency level
     */
    private String getUrgencyFromPriority(Integer priority) {
        if (priority == null) return "LOW";
        if (priority >= 5) return "EMERGENCY";
        if (priority >= 4) return "CRITICAL";
        if (priority >= 3) return "HIGH";
        if (priority >= 2) return "MEDIUM";
        return "LOW";
    }
}
