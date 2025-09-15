package com.uthsorgo.exception;

import com.fasterxml.jackson.annotation.JsonInclude;
import io.swagger.v3.oas.annotations.media.Schema;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;
import java.util.Map;

/**
 * Standard error response object for API errors.
 * 
 * This class provides a consistent structure for error responses
 * across the entire API, including validation errors and system errors.
 * 
 * @author Uthsorgo Team
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@JsonInclude(JsonInclude.Include.NON_NULL)
@Schema(description = "Standard error response object")
public class ErrorResponse {

    @Schema(description = "Timestamp when the error occurred", example = "2023-12-01T10:30:00Z")
    private Instant timestamp;

    @Schema(description = "HTTP status code", example = "400")
    private Integer status;

    @Schema(description = "Error type", example = "Bad Request")
    private String error;

    @Schema(description = "Error message", example = "Invalid input data")
    private String message;

    @Schema(description = "Request path where error occurred", example = "/api/v1/users")
    private String path;

    @Schema(description = "Validation errors by field name")
    private Map<String, String> validationErrors;

    @Schema(description = "Additional error details")
    private Map<String, Object> details;
}
