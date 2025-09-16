package com.uthsorgo.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.Instant;
import java.util.Collections;
import java.util.List;
import java.util.UUID;

/**
 * Patient artifacts controller for tests and reports management.
 * Provides CRUD operations for patient test reports with file upload support.
 */
@RestController
@RequestMapping("/patients/{patientId}")
@RequiredArgsConstructor
@Tag(name = "Patient Artifacts", description = "Patient tests and reports management")
public class PatientArtifactsController {

    // Simple JDBC access for read-only listing to unblock UI
    private final JdbcTemplate jdbcTemplate;
    
    @Value("${uthsorgo.supabase.url}")
    private String supabaseUrl;
    
    @Value("${file.upload-dir:./uploads}")
    private String uploadDir;

    @GetMapping("/tests")
    @PreAuthorize("permitAll()")
    @Operation(summary = "List tests for a patient")
    public ResponseEntity<List<PatientTestDTO>> listTests(@PathVariable UUID patientId) {
        String sql =
                "SELECT t.id, t.patient_id, t.provider_id, t.appointment_id, t.consultation_id, " +
                "       t.test_category_id, c.name AS test_name, c.test_code, c.sample_type, " +
                "       t.result_summary, t.abnormal_flags, t.created_at, t.updated_at " +
                "  FROM patient_tests t " +
                "  LEFT JOIN test_categories c ON t.test_category_id = c.id " +
                " WHERE t.patient_id = ? " +
                " ORDER BY t.created_at DESC NULLS LAST";

        RowMapper<PatientTestDTO> mapper = new RowMapper<PatientTestDTO>() {
            @Override
            public PatientTestDTO mapRow(ResultSet rs, int rowNum) throws SQLException {
                return new PatientTestDTO(
                        (UUID) rs.getObject("id"),
                        (UUID) rs.getObject("patient_id"),
                        (UUID) rs.getObject("provider_id"),
                        (UUID) rs.getObject("appointment_id"),
                        (UUID) rs.getObject("consultation_id"),
                        (UUID) rs.getObject("test_category_id"),
                        rs.getString("test_name"),
                        rs.getString("test_code"),
                        rs.getString("sample_type"),
                        rs.getString("result_summary"),
                        rs.getObject("abnormal_flags"),
                        rs.getTimestamp("created_at") != null ? rs.getTimestamp("created_at").toInstant() : null,
                        rs.getTimestamp("updated_at") != null ? rs.getTimestamp("updated_at").toInstant() : null
                );
            }
        };

        List<PatientTestDTO> rows = jdbcTemplate.query(sql, mapper, patientId);
        return ResponseEntity.ok(rows);
    }

    @GetMapping("/reports")
    @PreAuthorize("permitAll()")
    @Operation(summary = "List reports for a patient")
    public ResponseEntity<List<PatientReportDTO>> listReports(@PathVariable UUID patientId) {
        String sql =
                "SELECT id, patient_id, uploaded_by, related_test_id, related_consultation_id, " +
                "       report_type::text AS report_type, title, file_url, file_name, file_type, " +
                "       file_size_bytes, checksum_sha256, tags, created_at, updated_at " +
                "  FROM patient_reports " +
                " WHERE patient_id = ? " +
                " ORDER BY created_at DESC NULLS LAST";

        RowMapper<PatientReportDTO> mapper = new RowMapper<PatientReportDTO>() {
            @Override
            public PatientReportDTO mapRow(ResultSet rs, int rowNum) throws SQLException {
                return new PatientReportDTO(
                        (UUID) rs.getObject("id"),
                        (UUID) rs.getObject("patient_id"),
                        (UUID) rs.getObject("uploaded_by"),
                        (UUID) rs.getObject("related_test_id"),
                        (UUID) rs.getObject("related_consultation_id"),
                        rs.getString("report_type"),
                        rs.getString("title"),
                        rs.getString("file_url"),
                        rs.getString("file_name"),
                        rs.getString("file_type"),
                        rs.getObject("file_size_bytes") != null ? rs.getLong("file_size_bytes") : null,
                        rs.getString("checksum_sha256"),
                        rs.getArray("tags") != null ? (String[]) rs.getArray("tags").getArray() : null,
                        rs.getTimestamp("created_at") != null ? rs.getTimestamp("created_at").toInstant() : null,
                        rs.getTimestamp("updated_at") != null ? rs.getTimestamp("updated_at").toInstant() : null
                );
            }
        };

        List<PatientReportDTO> rows = jdbcTemplate.query(sql, mapper, patientId);
        return ResponseEntity.ok(rows);
    }

    @GetMapping("/consultation-tests")
    @PreAuthorize("permitAll()")
    @Operation(summary = "List test information per consultation via RPC")
    public ResponseEntity<List<ConsultationTestInfoDTO>> listConsultationTestsViaRpc(@PathVariable UUID patientId) {
        String sql = "SELECT consultation_id, test_id, test_name, test_code, test_description, result_summary, abnormal_flags " +
                "FROM get_patient_consultation_tests(?)";

        RowMapper<ConsultationTestInfoDTO> mapper = new RowMapper<ConsultationTestInfoDTO>() {
            @Override
            public ConsultationTestInfoDTO mapRow(ResultSet rs, int rowNum) throws SQLException {
                UUID consultationId = (UUID) rs.getObject("consultation_id");
                UUID testId = null;
                try {
                    testId = (UUID) rs.getObject("test_id");
                } catch (SQLException ignore) {
                    // older RPC without test_id column; leave null
                }
                String testName = rs.getString("test_name");
                String testCode = rs.getString("test_code");
                String testDescription = rs.getString("test_description");
                String resultSummary = rs.getString("result_summary");
                Object abnormalFlags = rs.getObject("abnormal_flags");
                return new ConsultationTestInfoDTO(
                        consultationId,
                        testId,
                        testName,
                        testCode,
                        testDescription,
                        resultSummary,
                        abnormalFlags
                );
            }
        };

        List<ConsultationTestInfoDTO> rows = jdbcTemplate.query(sql, mapper, patientId);
        return ResponseEntity.ok(rows);
    }

    @PostMapping("/reports")
    @PreAuthorize("hasAnyRole('PATIENT', 'PROVIDER', 'ADMIN')")
    @Operation(summary = "Upload a test report file")
    public ResponseEntity<PatientReportDTO> uploadReport(
            @PathVariable UUID patientId,
            @RequestParam("file") MultipartFile file,
            @RequestParam(value = "testId", required = false) UUID testId,
            @RequestParam(value = "consultationId", required = false) UUID consultationId,
            @RequestParam(value = "title", required = false) String title) {
        
        try {
            // Validate file
            if (file.isEmpty()) {
                return ResponseEntity.badRequest().build();
            }
            
            // Check file size (max 10MB)
            if (file.getSize() > 10 * 1024 * 1024) {
                return ResponseEntity.status(HttpStatus.PAYLOAD_TOO_LARGE).build();
            }
            
            // Validate file type
            String contentType = file.getContentType();
            if (contentType == null || (!contentType.startsWith("image/") && 
                !contentType.equals("application/pdf") && 
                !contentType.equals("application/msword") &&
                !contentType.equals("application/vnd.openxmlformats-officedocument.wordprocessingml.document"))) {
                return ResponseEntity.status(HttpStatus.UNSUPPORTED_MEDIA_TYPE).build();
            }
            
            // Create upload directory if it doesn't exist
            Path uploadPath = Paths.get(uploadDir, "reports", patientId.toString());
            Files.createDirectories(uploadPath);
            
            // Generate unique filename
            String originalFilename = file.getOriginalFilename();
            String fileExtension = originalFilename != null && originalFilename.contains(".") 
                ? originalFilename.substring(originalFilename.lastIndexOf(".")) 
                : "";
            String filename = UUID.randomUUID().toString() + fileExtension;
            Path filePath = uploadPath.resolve(filename);
            
            // Save file
            Files.copy(file.getInputStream(), filePath, StandardCopyOption.REPLACE_EXISTING);
            
            // Calculate file hash
            String checksum = calculateSHA256(filePath);
            
            // Generate public URL (assuming files are served from a static endpoint)
            String fileUrl = supabaseUrl + "/storage/v1/object/public/reports/" + patientId + "/" + filename;
            
            // Save to database
            UUID reportId = UUID.randomUUID();
            String sql = "INSERT INTO patient_reports (id, patient_id, uploaded_by, related_test_id, related_consultation_id, " +
                        "report_type, title, file_url, file_name, file_type, file_size_bytes, " +
                        "checksum_sha256, tags, created_at, updated_at) " +
                        "VALUES (?, ?, ?, ?, ?, ?::report_type, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())";
            
            jdbcTemplate.update(sql, 
                reportId, patientId, null, testId, consultationId,
                "DOCUMENT", title != null ? title : originalFilename, fileUrl, originalFilename,
                file.getContentType(), file.getSize(), checksum, null);
            
            // Return the created report
            PatientReportDTO report = new PatientReportDTO(
                reportId, patientId, null, testId, consultationId,
                "DOCUMENT", title != null ? title : originalFilename, fileUrl, originalFilename,
                file.getContentType(), file.getSize(), checksum, null,
                Instant.now(), Instant.now()
            );
            
            return ResponseEntity.status(HttpStatus.CREATED).body(report);
            
        } catch (IOException e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
        }
    }
    
    @DeleteMapping("/reports/{reportId}")
    @PreAuthorize("hasAnyRole('PATIENT', 'PROVIDER', 'ADMIN')")
    @Operation(summary = "Delete a test report")
    public ResponseEntity<Void> deleteReport(@PathVariable UUID patientId, @PathVariable UUID reportId) {
        try {
            // Get report details first
            String selectSql = "SELECT file_url FROM patient_reports WHERE id = ? AND patient_id = ?";
            String fileUrl = jdbcTemplate.queryForObject(selectSql, String.class, reportId, patientId);
            
            if (fileUrl == null) {
                return ResponseEntity.notFound().build();
            }
            
            // Extract filename from URL and delete file
            String filename = fileUrl.substring(fileUrl.lastIndexOf("/") + 1);
            Path filePath = Paths.get(uploadDir, "reports", patientId.toString(), filename);
            Files.deleteIfExists(filePath);
            
            // Delete from database
            String deleteSql = "DELETE FROM patient_reports WHERE id = ? AND patient_id = ?";
            int deleted = jdbcTemplate.update(deleteSql, reportId, patientId);
            
            if (deleted > 0) {
                return ResponseEntity.noContent().build();
            } else {
                return ResponseEntity.notFound().build();
            }
            
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
        }
    }
    
    @GetMapping("/reports/{reportId}")
    @PreAuthorize("hasAnyRole('PATIENT', 'PROVIDER', 'ADMIN')")
    @Operation(summary = "Get a specific report")
    public ResponseEntity<PatientReportDTO> getReport(@PathVariable UUID patientId, @PathVariable UUID reportId) {
        String sql = "SELECT id, patient_id, uploaded_by, related_test_id, related_consultation_id, " +
                    "report_type::text AS report_type, title, file_url, file_name, file_type, " +
                    "file_size_bytes, checksum_sha256, tags, created_at, updated_at " +
                    "FROM patient_reports " +
                    "WHERE id = ? AND patient_id = ?";
        
        RowMapper<PatientReportDTO> mapper = new RowMapper<PatientReportDTO>() {
            @Override
            public PatientReportDTO mapRow(ResultSet rs, int rowNum) throws SQLException {
                return new PatientReportDTO(
                    (UUID) rs.getObject("id"),
                    (UUID) rs.getObject("patient_id"),
                    (UUID) rs.getObject("uploaded_by"),
                    (UUID) rs.getObject("related_test_id"),
                    (UUID) rs.getObject("related_consultation_id"),
                    rs.getString("report_type"),
                    rs.getString("title"),
                    rs.getString("file_url"),
                    rs.getString("file_name"),
                    rs.getString("file_type"),
                    rs.getObject("file_size_bytes") != null ? rs.getLong("file_size_bytes") : null,
                    rs.getString("checksum_sha256"),
                    rs.getArray("tags") != null ? (String[]) rs.getArray("tags").getArray() : null,
                    rs.getTimestamp("created_at") != null ? rs.getTimestamp("created_at").toInstant() : null,
                    rs.getTimestamp("updated_at") != null ? rs.getTimestamp("updated_at").toInstant() : null
                );
            }
        };
        
        try {
            PatientReportDTO report = jdbcTemplate.queryForObject(sql, mapper, reportId, patientId);
            return ResponseEntity.ok(report);
        } catch (Exception e) {
            return ResponseEntity.notFound().build();
        }
    }
    
    private String calculateSHA256(Path filePath) throws IOException {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] fileBytes = Files.readAllBytes(filePath);
            byte[] hash = digest.digest(fileBytes);
            
            StringBuilder hexString = new StringBuilder();
            for (byte b : hash) {
                String hex = Integer.toHexString(0xff & b);
                if (hex.length() == 1) {
                    hexString.append('0');
                }
                hexString.append(hex);
            }
            return hexString.toString();
        } catch (NoSuchAlgorithmException e) {
            throw new IOException("SHA-256 algorithm not available", e);
        }
    }

    public record PatientTestDTO(
            UUID id,
            UUID patientId,
            UUID providerId,
            UUID appointmentId,
            UUID consultationId,
            UUID testCategoryId,
            String testName,
            String testCode,
            String sampleType,
            String resultSummary,
            Object abnormalFlags,
            Instant createdAt,
            Instant updatedAt
    ) {}

    public record PatientReportDTO(
            UUID id,
            UUID patientId,
            UUID uploadedBy,
            UUID relatedTestId,
            UUID relatedConsultationId,
            String reportType,
            String title,
            String fileUrl,
            String fileName,
            String fileType,
            Long fileSizeBytes,
            String checksumSha256,
            String[] tags,
            Instant createdAt,
            Instant updatedAt
    ) {}

    public record ConsultationTestInfoDTO(
            UUID consultationId,
            UUID testId,
            String testName,
            String testCode,
            String testDescription,
            String resultSummary,
            Object abnormalFlags
    ) {}
}
