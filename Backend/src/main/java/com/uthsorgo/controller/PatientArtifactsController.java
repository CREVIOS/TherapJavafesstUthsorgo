package com.uthsorgo.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import com.uthsorgo.service.AIAnalysisService;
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
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.Instant;
import java.util.Collections;
import java.util.List;
import java.util.UUID;
import software.amazon.awssdk.auth.credentials.AwsBasicCredentials;
import software.amazon.awssdk.auth.credentials.StaticCredentialsProvider;
import software.amazon.awssdk.regions.Region;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.S3Configuration;
import software.amazon.awssdk.services.s3.model.PutObjectRequest;
import java.net.URI;

/**
 * Patient artifacts controller for tests and reports management.
 * Provides CRUD operations for patient test reports with file upload support.
 */
@RestController
@RequestMapping("/patients/{patientId}")
@Tag(name = "Patient Artifacts", description = "Patient tests and reports management")
public class PatientArtifactsController {

    private final JdbcTemplate jdbcTemplate;
    private final AIAnalysisService aiAnalysisService;

    public PatientArtifactsController(JdbcTemplate jdbcTemplate, AIAnalysisService aiAnalysisService) {
        this.jdbcTemplate = jdbcTemplate;
        this.aiAnalysisService = aiAnalysisService;
    }

    @Value("${uthsorgo.supabase.url}")
    private String supabaseUrl;

    @Value("${file.upload-dir:./uploads}")
    private String uploadDir;

    @Value("${uthsorgo.jwt.secret}")
    private String signingSecret;

    @Value("${uthsorgo.backend.public-base-url:http://localhost:8081}")
    private String backendPublicBaseUrl;

    @Value("${uthsorgo.amazonS3.access-key}")
    private String s3AccessKey;
    @Value("${uthsorgo.amazonS3.secret-key}")
    private String s3SecretKey;
    @Value("${uthsorgo.amazonS3.region}")
    private String s3Region;
    @Value("${uthsorgo.amazonS3.reports-bucket}")
    private String s3Bucket;
    @Value("${uthsorgo.amazonS3.endpoint}")
    private String s3Endpoint;

    private S3Client buildS3Client() {
        S3Configuration s3conf = S3Configuration.builder()
                .pathStyleAccessEnabled(true)
                .build();
        return S3Client.builder()
                .credentialsProvider(
                        StaticCredentialsProvider.create(AwsBasicCredentials.create(s3AccessKey, s3SecretKey)))
                .endpointOverride(URI.create(s3Endpoint))
                .region(Region.of(s3Region))
                .serviceConfiguration(s3conf)
                .build();
    }

    @GetMapping("/tests")
    @PreAuthorize("permitAll()")
    @Operation(summary = "List tests for a patient")
    public ResponseEntity<List<PatientTestDTO>> listTests(@PathVariable UUID patientId) {
        String sql = "SELECT t.id, t.patient_id, t.provider_id, t.appointment_id, t.consultation_id, " +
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
                        rs.getTimestamp("updated_at") != null ? rs.getTimestamp("updated_at").toInstant() : null);
            }
        };

        List<PatientTestDTO> rows = jdbcTemplate.query(sql, mapper, patientId);
        return ResponseEntity.ok(rows);
    }

    @GetMapping("/test-categories/search")
    @PreAuthorize("permitAll()")
    @Operation(summary = "Search active test categories by name/code")
    public ResponseEntity<List<TestCategoryDTO>> searchTestCategories(
            @RequestParam("q") String query,
            @RequestParam(value = "limit", required = false, defaultValue = "20") int limit) {
        String sql = "SELECT id, name, test_code, sample_type, description FROM test_categories " +
                " WHERE is_active = true AND (LOWER(name) LIKE LOWER(CONCAT('%', ?, '%')) " +
                "    OR LOWER(test_code) LIKE LOWER(CONCAT('%', ?, '%'))) " +
                " ORDER BY name ASC LIMIT ?";
        RowMapper<TestCategoryDTO> mapper = new RowMapper<TestCategoryDTO>() {
            @Override
            public TestCategoryDTO mapRow(ResultSet rs, int rowNum) throws SQLException {
                return new TestCategoryDTO(
                        (UUID) rs.getObject("id"),
                        rs.getString("name"),
                        rs.getString("test_code"),
                        rs.getString("sample_type"),
                        rs.getString("description"));
            }
        };
        List<TestCategoryDTO> rows = jdbcTemplate.query(sql, mapper, query, query, Math.max(1, Math.min(limit, 100)));
        return ResponseEntity.ok(rows);
    }

    @PostMapping("/tests")
    @PreAuthorize("permitAll()")
    @Operation(summary = "Create a patient test record")
    public ResponseEntity<PatientTestDTO> createPatientTest(
            @PathVariable UUID patientId,
            @RequestBody CreatePatientTestRequest body) {
        UUID id = java.util.UUID.randomUUID();
        String sql = "INSERT INTO patient_tests (id, patient_id, provider_id, appointment_id, consultation_id, test_category_id, result_summary, abnormal_flags, created_at, updated_at) "
                +
                "VALUES (?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())";
        jdbcTemplate.update(sql, id, patientId, body.providerId, body.appointmentId, body.consultationId,
                body.testCategoryId, body.resultSummary, body.abnormalFlags);

        // Return composed DTO with category name
        String select = "SELECT t.id, t.patient_id, t.provider_id, t.appointment_id, t.consultation_id, t.test_category_id, "
                +
                "       c.name AS test_name, c.test_code, c.sample_type, t.result_summary, t.abnormal_flags, t.created_at, t.updated_at "
                +
                "  FROM patient_tests t LEFT JOIN test_categories c ON t.test_category_id = c.id WHERE t.id = ?";
        PatientTestDTO dto = jdbcTemplate.queryForObject(select, (rs, rn) -> new PatientTestDTO(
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
                rs.getTimestamp("created_at").toInstant(),
                rs.getTimestamp("updated_at").toInstant()), id);
        return ResponseEntity.status(HttpStatus.CREATED).body(dto);
    }

    @GetMapping("/reports")
    @PreAuthorize("permitAll()")
    @Operation(summary = "List reports for a patient")
    public ResponseEntity<List<PatientReportDTO>> listReports(@PathVariable UUID patientId) {
        String sql = "SELECT id, patient_id, related_test_id, related_consultation_id, " +
                "       report_type::text AS report_type, title, file_url, file_name, file_type, " +
                "       file_size_bytes, checksum_sha256, tags, created_at, updated_at, storage_path " +
                "  FROM patient_reports " +
                " WHERE patient_id = ? " +
                " ORDER BY created_at DESC NULLS LAST";

        RowMapper<PatientReportDTO> mapper = new RowMapper<PatientReportDTO>() {
            @Override
            public PatientReportDTO mapRow(ResultSet rs, int rowNum) throws SQLException {
                return new PatientReportDTO(
                        (UUID) rs.getObject("id"),
                        (UUID) rs.getObject("patient_id"),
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
                        rs.getTimestamp("updated_at") != null ? rs.getTimestamp("updated_at").toInstant() : null,
                        rs.getString("storage_path"));
            }
        };

        List<PatientReportDTO> rows = jdbcTemplate.query(sql, mapper, patientId);
        return ResponseEntity.ok(rows);
    }

    @GetMapping("/consultation-tests")
    @PreAuthorize("permitAll()")
    @Operation(summary = "List test information per consultation via RPC")
    public ResponseEntity<List<ConsultationTestInfoDTO>> listConsultationTestsViaRpc(@PathVariable UUID patientId) {
        String sql = "SELECT consultation_id, test_id, test_name, test_code, test_description, result_summary, abnormal_flags "
                +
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
                        abnormalFlags);
            }
        };

        List<ConsultationTestInfoDTO> rows = jdbcTemplate.query(sql, mapper, patientId);
        return ResponseEntity.ok(rows);
    }

    @GetMapping("/consultation-medications")
    @PreAuthorize("permitAll()")
    @Operation(summary = "List medication information per consultation via RPC")
    public ResponseEntity<List<ConsultationMedicationInfoDTO>> listConsultationMedicationsViaRpc(
            @PathVariable UUID patientId) {
        String sql = "SELECT consultation_id, medication_name, dosage, frequency " +
                "FROM get_patient_consultation_medications(?)";

        RowMapper<ConsultationMedicationInfoDTO> mapper = new RowMapper<ConsultationMedicationInfoDTO>() {
            @Override
            public ConsultationMedicationInfoDTO mapRow(ResultSet rs, int rowNum) throws SQLException {
                return new ConsultationMedicationInfoDTO(
                        (UUID) rs.getObject("consultation_id"),
                        rs.getString("medication_name"),
                        rs.getString("dosage"),
                        rs.getString("frequency"));
            }
        };

        List<ConsultationMedicationInfoDTO> rows = jdbcTemplate.query(sql, mapper, patientId);
        return ResponseEntity.ok(rows);
    }

    @GetMapping("/consultations/{consultationId}/tests")
    @PreAuthorize("permitAll()")
    @Operation(summary = "List tests for a patient and consultation (direct SQL)")
    public ResponseEntity<List<ConsultationTestInfoDTO>> listConsultationTestsForPatient(
            @PathVariable UUID patientId,
            @PathVariable UUID consultationId) {
        String sql = "SELECT t.consultation_id, t.id AS test_id, c.name AS test_name, c.test_code, c.description AS test_description, "
                +
                "       t.result_summary, t.abnormal_flags " +
                "  FROM patient_tests t " +
                "  LEFT JOIN test_categories c ON t.test_category_id = c.id " +
                " WHERE t.patient_id = ? AND t.consultation_id = ? " +
                " ORDER BY t.created_at DESC NULLS LAST";

        RowMapper<ConsultationTestInfoDTO> mapper = new RowMapper<ConsultationTestInfoDTO>() {
            @Override
            public ConsultationTestInfoDTO mapRow(ResultSet rs, int rowNum) throws SQLException {
                return new ConsultationTestInfoDTO(
                        (UUID) rs.getObject("consultation_id"),
                        (UUID) rs.getObject("test_id"),
                        rs.getString("test_name"),
                        rs.getString("test_code"),
                        rs.getString("test_description"),
                        rs.getString("result_summary"),
                        rs.getObject("abnormal_flags"));
            }
        };

        List<ConsultationTestInfoDTO> rows = jdbcTemplate.query(sql, mapper, patientId, consultationId);
        return ResponseEntity.ok(rows);
    }

    @GetMapping("/consultations/{consultationId}/medications")
    @PreAuthorize("permitAll()")
    @Operation(summary = "List medications for a patient and consultation (direct SQL)")
    public ResponseEntity<List<ConsultationMedicationInfoDTO>> listConsultationMedicationsForPatient(
            @PathVariable UUID patientId,
            @PathVariable UUID consultationId) {
        String sql = "SELECT consultation_id, medication_name, dosage, frequency " +
                "  FROM patient_medications " +
                " WHERE patient_id = ? AND consultation_id = ? " +
                " ORDER BY created_at DESC NULLS LAST";

        RowMapper<ConsultationMedicationInfoDTO> mapper = new RowMapper<ConsultationMedicationInfoDTO>() {
            @Override
            public ConsultationMedicationInfoDTO mapRow(ResultSet rs, int rowNum) throws SQLException {
                return new ConsultationMedicationInfoDTO(
                        (UUID) rs.getObject("consultation_id"),
                        rs.getString("medication_name"),
                        rs.getString("dosage"),
                        rs.getString("frequency"));
            }
        };

        List<ConsultationMedicationInfoDTO> rows = jdbcTemplate.query(sql, mapper, patientId, consultationId);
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

            // Generate unique filename
            String originalFilename = file.getOriginalFilename();
            String fileExtension = originalFilename != null && originalFilename.contains(".")
                    ? originalFilename.substring(originalFilename.lastIndexOf("."))
                    : "";
            String filename = UUID.randomUUID().toString() + fileExtension;

            // Calculate file hash from stream without saving locally
            String checksum;
            try (var inputForHash = file.getInputStream()) {
                checksum = calculateSHA256(inputForHash);
            }

            // Upload to Supabase S3-compatible storage
            String storagePath = patientId + "/" + filename;
            try (var input = file.getInputStream()) {
                S3Client s3 = buildS3Client();
                PutObjectRequest put = PutObjectRequest.builder()
                        .bucket(s3Bucket)
                        .key(storagePath)
                        .contentType(file.getContentType())
                        .build();
                s3.putObject(put, software.amazon.awssdk.core.sync.RequestBody.fromInputStream(input, file.getSize()));
            }
            // Public URL to Supabase Storage bucket "reports"
            String fileUrl = supabaseUrl + "/storage/v1/object/public/" + s3Bucket + "/" + storagePath;

            // Save to database
            UUID reportId = UUID.randomUUID();
            String sql = "INSERT INTO patient_reports (id, patient_id, related_test_id, related_consultation_id, " +
                    "report_type, title, file_url, file_name, file_type, file_size_bytes, " +
                    "checksum_sha256, tags, created_at, updated_at, storage_path) " +
                    "VALUES (?, ?, ?, ?, ?::public.report_type, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW(), ?)";

            jdbcTemplate.update(sql,
                    reportId, patientId, testId, consultationId,
                    "DOCUMENT", title != null ? title : originalFilename, fileUrl, originalFilename,
                    file.getContentType(), file.getSize(), checksum, null, storagePath);

            // Return the created report
            PatientReportDTO report = new PatientReportDTO(
                    reportId, patientId, testId, consultationId,
                    "DOCUMENT", title != null ? title : originalFilename, fileUrl, originalFilename,
                    file.getContentType(), file.getSize(), checksum, null,
                    Instant.now(), Instant.now(), storagePath);

            return ResponseEntity.status(HttpStatus.CREATED).body(report);

        } catch (IOException e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
        }
    }

    @PostMapping("/reports/analyze")
    @PreAuthorize("hasAnyRole('PATIENT', 'PROVIDER', 'ADMIN')")
    @Operation(summary = "Upload and analyze a test report file with AI")
    public ResponseEntity<?> uploadAndAnalyzeReport(
            @PathVariable UUID patientId,
            @RequestParam("file") MultipartFile file,
            @RequestParam(value = "testId", required = false) UUID testId,
            @RequestParam(value = "consultationId", required = false) UUID consultationId,
            @RequestParam(value = "title", required = false) String title,
            @RequestParam(value = "testCategory", required = false) String testCategory) {

        try {
            // Validate file
            if (file.isEmpty()) {
                return ResponseEntity.badRequest().body("File is required");
            }

            // Check file size (max 50MB for AI analysis)
            if (file.getSize() > 50 * 1024 * 1024) {
                return ResponseEntity.status(HttpStatus.PAYLOAD_TOO_LARGE)
                        .body("File too large for AI analysis (max 50MB)");
            }

            // Validate file type for AI analysis
            String contentType = file.getContentType();
            if (contentType == null || (!contentType.startsWith("image/") &&
                    !contentType.equals("application/pdf"))) {
                return ResponseEntity.status(HttpStatus.UNSUPPORTED_MEDIA_TYPE)
                        .body("Only PDF and image files are supported for AI analysis");
            }

            // First, upload the file to storage (reuse existing logic)
            String originalFilename = file.getOriginalFilename();
            String fileExtension = originalFilename != null && originalFilename.contains(".")
                    ? originalFilename.substring(originalFilename.lastIndexOf("."))
                    : "";
            String filename = UUID.randomUUID().toString() + fileExtension;

            // Calculate file hash
            String checksum;
            try (var inputForHash = file.getInputStream()) {
                checksum = calculateSHA256(inputForHash);
            }

            // Upload to Supabase S3-compatible storage
            String storagePath = patientId + "/" + filename;
            try (var input = file.getInputStream()) {
                S3Client s3 = buildS3Client();
                PutObjectRequest put = PutObjectRequest.builder()
                        .bucket(s3Bucket)
                        .key(storagePath)
                        .contentType(file.getContentType())
                        .build();
                s3.putObject(put, software.amazon.awssdk.core.sync.RequestBody.fromInputStream(input, file.getSize()));
            }

            String fileUrl = supabaseUrl + "/storage/v1/object/public/" + s3Bucket + "/" + storagePath;

            // Save to database first
            UUID reportId = UUID.randomUUID();
            String sql = "INSERT INTO patient_reports (id, patient_id, related_test_id, related_consultation_id, " +
                    "report_type, title, file_url, file_name, file_type, file_size_bytes, " +
                    "checksum_sha256, tags, created_at, updated_at, storage_path) " +
                    "VALUES (?, ?, ?, ?, ?::public.report_type, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW(), ?)";

            jdbcTemplate.update(sql,
                    reportId, patientId, testId, consultationId,
                    "DOCUMENT", title != null ? title : originalFilename, fileUrl, originalFilename,
                    file.getContentType(), file.getSize(), checksum, null, storagePath);

            // Build signed URL for AI to download securely (5-min expiry)
            String filenameOnly = filename.startsWith("/") ? filename.substring(filename.lastIndexOf('/') + 1)
                    : filename;
            long exp = Instant.now().getEpochSecond() + 300;
            String sig = generateSignature(patientId, filenameOnly, exp);
            String signedPath = "/api/v1/patients/" + patientId + "/reports/file/" + filenameOnly + "?exp=" + exp
                    + "&sig=" + sig;
            String signedUrl = backendPublicBaseUrl + signedPath;

            // Now analyze with AI (prefer signed URL)
            String patientContext = buildPatientContext(patientId);
            AIAnalysisService.TestAnalysisResult aiResult = aiAnalysisService.analyzeTestResult(
                    file, testCategory, patientContext, signedUrl);

            // Create or update patient test record with AI analysis
            UUID testRecordId = testId != null ? testId : UUID.randomUUID();
            String aiSummary = buildAISummary(aiResult);
            Object abnormalFlags = buildAbnormalFlags(aiResult);

            if (testId == null) {
                // Create new test record
                String testSql = "INSERT INTO patient_tests (id, patient_id, provider_id, appointment_id, " +
                        "consultation_id, test_category_id, result_summary, abnormal_flags, created_at, updated_at) " +
                        "VALUES (?, ?, ?, ?, ?, ?, ?, ?::jsonb, NOW(), NOW())";

                UUID testCategoryId = findOrCreateTestCategory(testCategory, aiResult.getTestName());
                jdbcTemplate.update(testSql, testRecordId, patientId, null, null,
                        consultationId, testCategoryId, aiSummary, abnormalFlags);
            } else {
                // Update existing test record
                String updateSql = "UPDATE patient_tests SET result_summary = ?, abnormal_flags = ?::jsonb, updated_at = NOW() "
                        +
                        "WHERE id = ? AND patient_id = ?";
                jdbcTemplate.update(updateSql, aiSummary, abnormalFlags, testId, patientId);
            }

            // Update report to link with test
            if (testId == null) {
                String updateReportSql = "UPDATE patient_reports SET related_test_id = ? WHERE id = ?";
                jdbcTemplate.update(updateReportSql, testRecordId, reportId);
            }

            // Return combined result
            var response = new AnalysisResponse();
            response.reportId = reportId;
            response.testId = testRecordId;
            response.fileUrl = fileUrl;
            response.aiAnalysis = aiResult;
            response.success = true;
            response.message = "File uploaded and analyzed successfully";

            return ResponseEntity.status(HttpStatus.CREATED).body(response);

        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body("Analysis failed: " + e.getMessage());
        }
    }

    private String buildPatientContext(UUID patientId) {
        try {
            // Get basic patient info for context
            String sql = "SELECT u.name, pu.date_of_birth, pu.gender FROM users u " +
                    "LEFT JOIN patient_users pu ON u.id = pu.user_id WHERE u.id = ?";
            var result = jdbcTemplate.queryForMap(sql, patientId);

            StringBuilder context = new StringBuilder();
            if (result.get("name") != null) {
                context.append("Patient: ").append(result.get("name"));
            }
            if (result.get("date_of_birth") != null) {
                context.append(", DOB: ").append(result.get("date_of_birth"));
            }
            if (result.get("gender") != null) {
                context.append(", Gender: ").append(result.get("gender"));
            }

            return context.toString();
        } catch (Exception e) {
            return "Patient ID: " + patientId;
        }
    }

    private String buildAISummary(AIAnalysisService.TestAnalysisResult aiResult) {
        StringBuilder summary = new StringBuilder();

        if (aiResult.getTestName() != null) {
            summary.append("Test: ").append(aiResult.getTestName()).append("\n");
        }

        if (aiResult.getSummary() != null) {
            summary.append("AI Analysis: ").append(aiResult.getSummary()).append("\n");
        }

        if (aiResult.getAbnormalFindings() != null && !aiResult.getAbnormalFindings().isEmpty()) {
            summary.append("Abnormal Findings: ").append(String.join(", ", aiResult.getAbnormalFindings()))
                    .append("\n");
        }

        if (aiResult.getRecommendations() != null && !aiResult.getRecommendations().isEmpty()) {
            summary.append("Recommendations: ").append(String.join(", ", aiResult.getRecommendations()));
        }

        return summary.toString();
    }

    private Object buildAbnormalFlags(AIAnalysisService.TestAnalysisResult aiResult) {
        try {
            var flags = new java.util.HashMap<String, Object>();
            flags.put("requires_attention", aiResult.getRequiresAttention());
            flags.put("abnormal_count",
                    aiResult.getAbnormalFindings() != null ? aiResult.getAbnormalFindings().size() : 0);
            flags.put("ai_processed", true);
            flags.put("processed_pages", aiResult.getProcessedPages());

            // Add abnormal test results
            if (aiResult.getTestResults() != null) {
                var abnormalResults = aiResult.getTestResults().stream()
                        .filter(tr -> tr instanceof java.util.Map)
                        .map(tr -> (java.util.Map<String, Object>) tr)
                        .filter(tr -> {
                            String status = (String) tr.get("status");
                            return status != null && !status.equals("normal") && !status.equals("unknown");
                        })
                        .toList();
                flags.put("abnormal_results", abnormalResults);
            }

            return new com.fasterxml.jackson.databind.ObjectMapper().writeValueAsString(flags);
        } catch (Exception e) {
            return "{}";
        }
    }

    private UUID findOrCreateTestCategory(String testCategory, String testName) {
        if (testCategory == null || testCategory.trim().isEmpty()) {
            testCategory = testName != null ? testName : "AI Analyzed Test";
        }

        try {
            // Try to find existing category
            String findSql = "SELECT id FROM test_categories WHERE LOWER(name) = LOWER(?) LIMIT 1";
            return jdbcTemplate.queryForObject(findSql, UUID.class, testCategory);
        } catch (Exception e) {
            // Create new category
            try {
                UUID categoryId = UUID.randomUUID();
                String insertSql = "INSERT INTO test_categories (id, name, test_code, description, is_active, created_at, updated_at) "
                        +
                        "VALUES (?, ?, ?, ?, true, NOW(), NOW())";
                jdbcTemplate.update(insertSql, categoryId, testCategory, null, "AI-generated test category");
                return categoryId;
            } catch (Exception ex) {
                // Return a default category if creation fails
                return null;
            }
        }
    }

    // Response DTO for analysis endpoint
    public static class AnalysisResponse {
        public UUID reportId;
        public UUID testId;
        public String fileUrl;
        public AIAnalysisService.TestAnalysisResult aiAnalysis;
        public boolean success;
        public String message;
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

            // Delete object from Supabase S3 storage
            String storagePath = jdbcTemplate.queryForObject(
                    "SELECT storage_path FROM patient_reports WHERE id = ? AND patient_id = ?",
                    String.class, reportId, patientId);
            if (storagePath != null && !storagePath.isBlank()) {
                try {
                    software.amazon.awssdk.services.s3.model.DeleteObjectRequest del = software.amazon.awssdk.services.s3.model.DeleteObjectRequest
                            .builder()
                            .bucket(s3Bucket)
                            .key(storagePath)
                            .build();
                    buildS3Client().deleteObject(del);
                } catch (Exception ignore) {
                    // proceed with DB delete even if storage delete fails
                }
            }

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
        String sql = "SELECT id, patient_id, related_test_id, related_consultation_id, " +
                "report_type::text AS report_type, title, file_url, file_name, file_type, " +
                "file_size_bytes, checksum_sha256, tags, created_at, updated_at, storage_path " +
                "FROM patient_reports " +
                "WHERE id = ? AND patient_id = ?";

        RowMapper<PatientReportDTO> mapper = new RowMapper<PatientReportDTO>() {
            @Override
            public PatientReportDTO mapRow(ResultSet rs, int rowNum) throws SQLException {
                return new PatientReportDTO(
                        (UUID) rs.getObject("id"),
                        (UUID) rs.getObject("patient_id"),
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
                        rs.getTimestamp("updated_at") != null ? rs.getTimestamp("updated_at").toInstant() : null,
                        rs.getString("storage_path"));
            }
        };

        try {
            PatientReportDTO report = jdbcTemplate.queryForObject(sql, mapper, reportId, patientId);
            return ResponseEntity.ok(report);
        } catch (Exception e) {
            return ResponseEntity.notFound().build();
        }
    }

    @GetMapping("/reports/file/{filename}")
    @PreAuthorize("permitAll()")
    @Operation(summary = "Download a report file by filename")
    public ResponseEntity<?> downloadReportFile(
            @PathVariable UUID patientId,
            @PathVariable String filename,
            @RequestParam(value = "exp", required = false) Long exp,
            @RequestParam(value = "sig", required = false) String sig) {
        try {
            // Require a valid signature for public access
            if (exp == null || sig == null || !verifySignature(patientId, filename, exp, sig)) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN).body("Access denied");
            }
            if (Instant.now().getEpochSecond() > exp) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN).body("Link expired");
            }
            // Stream file from Supabase S3
            String storagePath = jdbcTemplate.queryForObject(
                    "SELECT storage_path FROM patient_reports WHERE file_url LIKE ? AND patient_id = ? LIMIT 1",
                    String.class, "%" + filename, patientId);
            if (storagePath == null || storagePath.isBlank()) {
                return ResponseEntity.status(HttpStatus.NOT_FOUND).body("File not found in storage.");
            }

            S3Client s3 = buildS3Client();
            software.amazon.awssdk.services.s3.model.GetObjectRequest get = software.amazon.awssdk.services.s3.model.GetObjectRequest
                    .builder()
                    .bucket(s3Bucket)
                    .key(storagePath)
                    .build();
            byte[] bytes = s3.getObjectAsBytes(get).asByteArray();

            // Determine content type and filename
            String selectSql = "SELECT file_name, file_type FROM patient_reports WHERE file_url LIKE ? AND patient_id = ? LIMIT 1";
            String originalName;
            String contentType;
            try {
                var map = jdbcTemplate.queryForMap(selectSql, "%" + filename, patientId);
                originalName = (String) map.getOrDefault("file_name", filename);
                contentType = (String) map.getOrDefault("file_type", "application/octet-stream");
            } catch (Exception ex) {
                originalName = filename;
                contentType = "application/octet-stream";
            }

            return ResponseEntity.ok()
                    .header("Content-Disposition", "inline; filename=\"" + originalName + "\"")
                    .header("Content-Type", contentType)
                    .body(bytes);
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
        }
    }

    @GetMapping("/reports/{reportId}/signed-url")
    @PreAuthorize("hasAnyRole('PATIENT', 'PROVIDER', 'ADMIN')")
    @Operation(summary = "Create a signed URL to download a report by ID")
    public ResponseEntity<?> createSignedUrl(
            @PathVariable UUID patientId,
            @PathVariable UUID reportId) {
        try {
            String sql = "SELECT storage_path FROM patient_reports WHERE id = ? AND patient_id = ?";
            String storagePath;
            try {
                storagePath = jdbcTemplate.queryForObject(sql, String.class, reportId, patientId);
            } catch (Exception ex) {
                return ResponseEntity.notFound().build();
            }
            if (storagePath == null || !storagePath.contains("/")) {
                return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body("Invalid storage path");
            }
            String filename = storagePath.substring(storagePath.lastIndexOf('/') + 1);
            long exp = Instant.now().getEpochSecond() + 300; // 5 minutes
            String sig = generateSignature(patientId, filename, exp);
            String urlPath = "/api/v1/patients/" + patientId + "/reports/file/" + filename + "?exp=" + exp + "&sig="
                    + sig;
            return ResponseEntity.ok(Collections.singletonMap("urlPath", urlPath));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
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

    private String calculateSHA256(java.io.InputStream inputStream) throws IOException {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] buffer = new byte[8192];
            int bytesRead;
            while ((bytesRead = inputStream.read(buffer)) != -1) {
                digest.update(buffer, 0, bytesRead);
            }
            byte[] hash = digest.digest();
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
        } finally {
            try {
                inputStream.close();
            } catch (IOException ignore) {
            }
        }
    }

    private String generateSignature(UUID patientId, String filename, long exp) throws Exception {
        String data = patientId.toString() + ":" + filename + ":" + exp;
        Mac mac = Mac.getInstance("HmacSHA256");
        mac.init(new SecretKeySpec(signingSecret.getBytes(java.nio.charset.StandardCharsets.UTF_8), "HmacSHA256"));
        byte[] raw = mac.doFinal(data.getBytes(java.nio.charset.StandardCharsets.UTF_8));
        return bytesToHex(raw);
    }

    private boolean verifySignature(UUID patientId, String filename, long exp, String sig) {
        try {
            String expected = generateSignature(patientId, filename, exp);
            return constantTimeEquals(expected, sig);
        } catch (Exception e) {
            return false;
        }
    }

    private boolean constantTimeEquals(String a, String b) {
        if (a == null || b == null || a.length() != b.length())
            return false;
        int result = 0;
        for (int i = 0; i < a.length(); i++) {
            result |= a.charAt(i) ^ b.charAt(i);
        }
        return result == 0;
    }

    private static String bytesToHex(byte[] bytes) {
        StringBuilder sb = new StringBuilder(bytes.length * 2);
        for (byte b : bytes) {
            sb.append(String.format("%02x", b));
        }
        return sb.toString();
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
            Instant updatedAt) {
    }

    public record PatientReportDTO(
            UUID id,
            UUID patient_id,
            UUID related_test_id,
            UUID related_consultation_id,
            String report_type,
            String title,
            String file_url,
            String file_name,
            String file_type,
            Long file_size_bytes,
            String checksum_sha256,
            String[] tags,
            Instant created_at,
            Instant updated_at,
            String storage_path) {
    }

    public record ConsultationTestInfoDTO(
            UUID consultationId,
            UUID testId,
            String testName,
            String testCode,
            String testDescription,
            String resultSummary,
            Object abnormalFlags) {
    }

    public record ConsultationMedicationInfoDTO(
            UUID consultationId,
            String medicationName,
            String dosage,
            String frequency) {
    }

    public record TestCategoryDTO(
            UUID id,
            String name,
            String testCode,
            String sampleType,
            String description) {
    }

    public record CreatePatientTestRequest(
            UUID providerId,
            UUID appointmentId,
            UUID consultationId,
            UUID testCategoryId,
            String resultSummary,
            Object abnormalFlags) {
    }
}
