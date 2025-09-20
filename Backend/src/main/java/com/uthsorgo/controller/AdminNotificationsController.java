package com.uthsorgo.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/admin/notifications")
@RequiredArgsConstructor
@Tag(name = "Admin Notifications", description = "Admin access to notification delivery logs")
public class AdminNotificationsController {

    private final JdbcTemplate jdbcTemplate;

    public record DeliveryLog(
            UUID id,
            UUID userId,
            UUID notificationId,
            String type,
            String title,
            String deliveryMethod,
            String deliveryStatus,
            Instant createdAt,
            Instant sentAt,
            Instant deliveredAt,
            String failedReason) {
    }

    private static final RowMapper<DeliveryLog> LOG_MAPPER = new RowMapper<DeliveryLog>() {
        @Override
        public DeliveryLog mapRow(ResultSet rs, int rowNum) throws SQLException {
            return new DeliveryLog(
                    (UUID) rs.getObject("id"),
                    (UUID) rs.getObject("user_id"),
                    (UUID) rs.getObject("notification_id"),
                    rs.getString("type"),
                    rs.getString("title"),
                    rs.getString("delivery_method"),
                    rs.getString("delivery_status"),
                    rs.getTimestamp("created_at") != null ? rs.getTimestamp("created_at").toInstant() : null,
                    rs.getTimestamp("sent_at") != null ? rs.getTimestamp("sent_at").toInstant() : null,
                    rs.getTimestamp("delivered_at") != null ? rs.getTimestamp("delivered_at").toInstant() : null,
                    rs.getString("failed_reason"));
        }
    };

    @GetMapping("/logs")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "List recent delivery logs")
    public ResponseEntity<List<DeliveryLog>> listLogs(@RequestParam(defaultValue = "50") int limit) {
        limit = Math.max(1, Math.min(limit, 500));
        String sql = "SELECT id, user_id, notification_id, type, title, delivery_method, delivery_status, created_at, sent_at, delivered_at, failed_reason "
                +
                "FROM notifications_delivery_log ORDER BY created_at DESC NULLS LAST LIMIT ?";
        return ResponseEntity.ok(jdbcTemplate.query(sql, LOG_MAPPER, limit));
    }
}
