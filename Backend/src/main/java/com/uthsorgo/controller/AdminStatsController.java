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
import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/admin/stats")
@RequiredArgsConstructor
@Tag(name = "Admin Stats", description = "Daily aggregates for admin dashboard")
public class AdminStatsController {

    private final JdbcTemplate jdbcTemplate;

    public record DailyCount(String day, long count) {
    }

    public record DailyNotifications(String day, long total, long delivered, long failed, long pending) {
    }

    @GetMapping("/appointments/daily")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Daily appointments count for last N days")
    public ResponseEntity<List<DailyCount>> appointmentsDaily(@RequestParam(defaultValue = "30") int days) {
        days = Math.max(1, Math.min(days, 365));
        String sql = "SELECT (date_trunc('day', appointment_date)::date)::text as day, COUNT(*) as cnt " +
                "FROM appointments " +
                "WHERE appointment_date >= CURRENT_DATE - INTERVAL '" + days + " days' " +
                "GROUP BY 1 ORDER BY 1";
        RowMapper<DailyCount> mapper = new RowMapper<DailyCount>() {
            @Override
            public DailyCount mapRow(ResultSet rs, int rowNum) throws SQLException {
                return new DailyCount(rs.getString("day"), rs.getLong("cnt"));
            }
        };
        return ResponseEntity.ok(jdbcTemplate.query(sql, mapper));
    }

    @GetMapping("/health-metrics/daily")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Daily health metrics count for last N days")
    public ResponseEntity<List<DailyCount>> healthMetricsDaily(@RequestParam(defaultValue = "30") int days) {
        days = Math.max(1, Math.min(days, 365));
        String sql = "SELECT (date_trunc('day', \"timestamp\")::date)::text as day, COUNT(*) as cnt " +
                "FROM health_metrics " +
                "WHERE \"timestamp\" >= NOW() - INTERVAL '" + days + " days' " +
                "GROUP BY 1 ORDER BY 1";
        RowMapper<DailyCount> mapper = (rs, rn) -> new DailyCount(rs.getString("day"), rs.getLong("cnt"));
        return ResponseEntity.ok(jdbcTemplate.query(sql, mapper));
    }

    @GetMapping("/notifications/daily")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Daily notification deliveries for last N days")
    public ResponseEntity<List<DailyNotifications>> notificationsDaily(@RequestParam(defaultValue = "30") int days) {
        days = Math.max(1, Math.min(days, 365));
        String sql = "SELECT (date_trunc('day', created_at)::date)::text as day, " +
                "COUNT(*) as total, " +
                "COUNT(*) FILTER (WHERE delivery_status = 'delivered') as delivered, " +
                "COUNT(*) FILTER (WHERE delivery_status = 'failed') as failed, " +
                "COUNT(*) FILTER (WHERE delivery_status = 'pending') as pending " +
                "FROM notifications_delivery_log " +
                "WHERE created_at >= NOW() - INTERVAL '" + days + " days' " +
                "GROUP BY 1 ORDER BY 1";
        RowMapper<DailyNotifications> mapper = (rs, rn) -> new DailyNotifications(
                rs.getString("day"), rs.getLong("total"), rs.getLong("delivered"), rs.getLong("failed"),
                rs.getLong("pending"));
        return ResponseEntity.ok(jdbcTemplate.query(sql, mapper));
    }
}
