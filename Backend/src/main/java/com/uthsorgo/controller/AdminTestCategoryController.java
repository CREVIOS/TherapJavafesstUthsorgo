package com.uthsorgo.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/admin/test-categories")
@RequiredArgsConstructor
@Tag(name = "Admin Test Categories", description = "Admin CRUD for test categories")
public class AdminTestCategoryController {

    private final JdbcTemplate jdbcTemplate;

    public record TestCategory(
            UUID id,
            String name,
            String testCode,
            String sampleType,
            String description,
            boolean isActive,
            Instant createdAt,
            Instant updatedAt) {
    }

    public record CreateRequest(
            @NotBlank String name,
            String testCode,
            String sampleType,
            String description) {
    }

    public record UpdateRequest(
            String name,
            String testCode,
            String sampleType,
            String description,
            Boolean isActive) {
    }

    private static final RowMapper<TestCategory> MAPPER = new RowMapper<TestCategory>() {
        @Override
        public TestCategory mapRow(ResultSet rs, int rowNum) throws SQLException {
            return new TestCategory(
                    (UUID) rs.getObject("id"),
                    rs.getString("name"),
                    rs.getString("test_code"),
                    rs.getString("sample_type"),
                    rs.getString("description"),
                    rs.getBoolean("is_active"),
                    rs.getTimestamp("created_at") != null ? rs.getTimestamp("created_at").toInstant() : null,
                    rs.getTimestamp("updated_at") != null ? rs.getTimestamp("updated_at").toInstant() : null);
        }
    };

    @GetMapping
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "List test categories")
    public ResponseEntity<List<TestCategory>> list(
            @RequestParam(value = "q", required = false) String q,
            @RequestParam(value = "activeOnly", required = false, defaultValue = "false") boolean activeOnly,
            @RequestParam(value = "limit", required = false, defaultValue = "100") int limit) {
        limit = Math.max(1, Math.min(limit, 500));
        StringBuilder sql = new StringBuilder(
                "SELECT id, name, test_code, sample_type, description, is_active, created_at, updated_at FROM test_categories WHERE 1=1");
        java.util.List<Object> params = new java.util.ArrayList<>();
        if (activeOnly) {
            sql.append(" AND is_active = true");
        }
        if (q != null && !q.isBlank()) {
            sql.append(
                    " AND (LOWER(name) LIKE LOWER(CONCAT('%', ?, '%')) OR LOWER(test_code) LIKE LOWER(CONCAT('%', ?, '%')))");
            params.add(q);
            params.add(q);
        }
        sql.append(" ORDER BY name ASC LIMIT ?");
        params.add(limit);
        List<TestCategory> rows = jdbcTemplate.query(sql.toString(), MAPPER, params.toArray());
        return ResponseEntity.ok(rows);
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    @Transactional
    @Operation(summary = "Create a test category")
    public ResponseEntity<TestCategory> create(@Valid @RequestBody CreateRequest req) {
        UUID id = UUID.randomUUID();
        String sql = "INSERT INTO test_categories (id, name, test_code, sample_type, description, is_active, created_at, updated_at) "
                +
                "VALUES (?, ?, ?, ?, ?, true, NOW(), NOW())";
        jdbcTemplate.update(sql, id, req.name(), req.testCode(), req.sampleType(), req.description());
        TestCategory created = jdbcTemplate.queryForObject(
                "SELECT id, name, test_code, sample_type, description, is_active, created_at, updated_at FROM test_categories WHERE id = ?",
                MAPPER, id);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @PatchMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    @Transactional
    @Operation(summary = "Update a test category")
    public ResponseEntity<TestCategory> update(@PathVariable UUID id, @RequestBody UpdateRequest req) {
        // Build dynamic update
        StringBuilder sql = new StringBuilder("UPDATE test_categories SET ");
        java.util.List<Object> params = new java.util.ArrayList<>();
        boolean first = true;
        if (req.name() != null) {
            sql.append(first ? "" : " ,").append(" name = ?");
            params.add(req.name());
            first = false;
        }
        if (req.testCode() != null) {
            sql.append(first ? "" : " ,").append(" test_code = ?");
            params.add(req.testCode());
            first = false;
        }
        if (req.sampleType() != null) {
            sql.append(first ? "" : " ,").append(" sample_type = ?");
            params.add(req.sampleType());
            first = false;
        }
        if (req.description() != null) {
            sql.append(first ? "" : " ,").append(" description = ?");
            params.add(req.description());
            first = false;
        }
        if (req.isActive() != null) {
            sql.append(first ? "" : " ,").append(" is_active = ?");
            params.add(req.isActive());
            first = false;
        }
        sql.append(first ? " updated_at = NOW()" : " , updated_at = NOW()");
        sql.append(" WHERE id = ?");
        params.add(id);
        int updated = jdbcTemplate.update(sql.toString(), params.toArray());
        if (updated == 0) {
            return ResponseEntity.notFound().build();
        }
        TestCategory out = jdbcTemplate.queryForObject(
                "SELECT id, name, test_code, sample_type, description, is_active, created_at, updated_at FROM test_categories WHERE id = ?",
                MAPPER, id);
        return ResponseEntity.ok(out);
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    @Transactional
    @Operation(summary = "Delete a test category")
    public ResponseEntity<Map<String, Object>> delete(@PathVariable UUID id) {
        int deleted = jdbcTemplate.update("DELETE FROM test_categories WHERE id = ?", id);
        if (deleted == 0) {
            return ResponseEntity.notFound().build();
        }
        return ResponseEntity.ok(Map.of("deleted", true));
    }
}
