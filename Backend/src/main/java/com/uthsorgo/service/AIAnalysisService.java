package com.uthsorgo.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.http.*;
import org.springframework.stereotype.Service;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.RestTemplate;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.time.Duration;
import java.util.Map;

@Service
@RequiredArgsConstructor
@Slf4j
public class AIAnalysisService {

    private final RestTemplate restTemplate;
    private final ObjectMapper objectMapper;

    @Value("${uthsorgo.ai.service-url}")
    private String aiServiceUrl;

    @Value("${uthsorgo.ai.timeout:60}")
    private int timeoutSeconds;

    public TestAnalysisResult analyzeTestResult(MultipartFile file, String testCategory, String patientContext,
            String fileUrl) throws IOException {
        log.info("Analyzing test result file: {} (size: {} bytes)", file.getOriginalFilename(), file.getSize());

        // Prepare the multipart request
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.MULTIPART_FORM_DATA);

        MultiValueMap<String, Object> body = new LinkedMultiValueMap<>();

        // Prefer passing a signed URL to reduce payload size; fallback to direct file
        // upload
        if (fileUrl != null && !fileUrl.trim().isEmpty()) {
            body.add("file_url", fileUrl);
        } else {
            ByteArrayResource fileResource = new ByteArrayResource(file.getBytes()) {
                @Override
                public String getFilename() {
                    return file.getOriginalFilename();
                }
            };
            body.add("file", fileResource);
        }

        // Add optional parameters
        if (testCategory != null && !testCategory.trim().isEmpty()) {
            body.add("test_category", testCategory);
        }
        if (patientContext != null && !patientContext.trim().isEmpty()) {
            body.add("patient_context", patientContext);
        }

        HttpEntity<MultiValueMap<String, Object>> requestEntity = new HttpEntity<>(body, headers);

        try {
            // Configure timeout
            restTemplate.getRequestFactory();

            // Make the API call
            String url = aiServiceUrl + "/test-analysis/analyze";
            log.debug("Calling AI service at: {}", url);

            ResponseEntity<String> response = restTemplate.exchange(
                    url,
                    HttpMethod.POST,
                    requestEntity,
                    String.class);

            if (response.getStatusCode() == HttpStatus.OK && response.getBody() != null) {
                // Parse the JSON response
                Map<String, Object> responseData = objectMapper.readValue(response.getBody(), Map.class);
                return mapToTestAnalysisResult(responseData);
            } else {
                log.error("AI service returned status: {}", response.getStatusCode());
                throw new RuntimeException("AI analysis failed with status: " + response.getStatusCode());
            }

        } catch (Exception e) {
            log.error("Error calling AI service: {}", e.getMessage(), e);
            throw new RuntimeException("AI analysis failed: " + e.getMessage(), e);
        }
    }

    private TestAnalysisResult mapToTestAnalysisResult(Map<String, Object> responseData) {
        TestAnalysisResult result = new TestAnalysisResult();

        result.setTestName((String) responseData.get("test_name"));
        result.setTestDate((String) responseData.get("test_date"));
        result.setSummary((String) responseData.get("summary"));
        result.setRequiresAttention((Boolean) responseData.getOrDefault("requires_attention", false));
        result.setProcessedPages((Integer) responseData.getOrDefault("processed_pages", 1));

        // Map patient info
        Map<String, Object> patientInfo = (Map<String, Object>) responseData.get("patient_info");
        if (patientInfo != null) {
            TestAnalysisResult.PatientInfo pi = new TestAnalysisResult.PatientInfo();
            pi.setName((String) patientInfo.get("name"));
            pi.setAge((String) patientInfo.get("age"));
            pi.setGender((String) patientInfo.get("gender"));
            result.setPatientInfo(pi);
        }

        // Convert lists safely
        result.setAbnormalFindings(objectMapper.convertValue(
                responseData.getOrDefault("abnormal_findings", java.util.List.of()),
                java.util.List.class));

        result.setRecommendations(objectMapper.convertValue(
                responseData.getOrDefault("recommendations", java.util.List.of()),
                java.util.List.class));

        result.setTestResults(objectMapper.convertValue(
                responseData.getOrDefault("test_results", java.util.List.of()),
                java.util.List.class));

        log.info("Successfully mapped AI analysis result for test: {}", result.getTestName());
        return result;
    }

    // DTO classes for the AI service response
    public static class TestAnalysisResult {
        private String testName;
        private String testDate;
        private PatientInfo patientInfo;
        private java.util.List<TestResult> testResults;
        private java.util.List<String> abnormalFindings;
        private String summary;
        private java.util.List<String> recommendations;
        private Boolean requiresAttention;
        private Integer processedPages;

        // Getters and setters
        public String getTestName() {
            return testName;
        }

        public void setTestName(String testName) {
            this.testName = testName;
        }

        public String getTestDate() {
            return testDate;
        }

        public void setTestDate(String testDate) {
            this.testDate = testDate;
        }

        public PatientInfo getPatientInfo() {
            return patientInfo;
        }

        public void setPatientInfo(PatientInfo patientInfo) {
            this.patientInfo = patientInfo;
        }

        public java.util.List<TestResult> getTestResults() {
            return testResults;
        }

        public void setTestResults(java.util.List<TestResult> testResults) {
            this.testResults = testResults;
        }

        public java.util.List<String> getAbnormalFindings() {
            return abnormalFindings;
        }

        public void setAbnormalFindings(java.util.List<String> abnormalFindings) {
            this.abnormalFindings = abnormalFindings;
        }

        public String getSummary() {
            return summary;
        }

        public void setSummary(String summary) {
            this.summary = summary;
        }

        public java.util.List<String> getRecommendations() {
            return recommendations;
        }

        public void setRecommendations(java.util.List<String> recommendations) {
            this.recommendations = recommendations;
        }

        public Boolean getRequiresAttention() {
            return requiresAttention;
        }

        public void setRequiresAttention(Boolean requiresAttention) {
            this.requiresAttention = requiresAttention;
        }

        public Integer getProcessedPages() {
            return processedPages;
        }

        public void setProcessedPages(Integer processedPages) {
            this.processedPages = processedPages;
        }

        public static class PatientInfo {
            private String name;
            private String age;
            private String gender;

            public String getName() {
                return name;
            }

            public void setName(String name) {
                this.name = name;
            }

            public String getAge() {
                return age;
            }

            public void setAge(String age) {
                this.age = age;
            }

            public String getGender() {
                return gender;
            }

            public void setGender(String gender) {
                this.gender = gender;
            }
        }

        public static class TestResult {
            private String parameter;
            private String value;
            private String unit;
            private String referenceRange;
            private String status;

            public String getParameter() {
                return parameter;
            }

            public void setParameter(String parameter) {
                this.parameter = parameter;
            }

            public String getValue() {
                return value;
            }

            public void setValue(String value) {
                this.value = value;
            }

            public String getUnit() {
                return unit;
            }

            public void setUnit(String unit) {
                this.unit = unit;
            }

            public String getReferenceRange() {
                return referenceRange;
            }

            public void setReferenceRange(String referenceRange) {
                this.referenceRange = referenceRange;
            }

            public String getStatus() {
                return status;
            }

            public void setStatus(String status) {
                this.status = status;
            }
        }
    }
}