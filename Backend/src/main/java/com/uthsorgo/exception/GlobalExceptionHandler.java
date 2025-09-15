package com.uthsorgo.exception;

import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.context.request.WebRequest;
import org.springframework.web.context.request.async.AsyncRequestTimeoutException;
import org.springframework.web.servlet.resource.NoResourceFoundException;
import org.apache.commons.lang3.StringUtils;
import org.apache.commons.lang3.exception.ExceptionUtils;

import java.io.IOException;
import java.time.Instant;
import java.util.HashMap;
import java.util.Map;
import jakarta.servlet.http.HttpServletRequest;

/**
 * Global exception handler for the application.
 * 
 * This class handles all exceptions thrown by the application and
 * returns appropriate HTTP responses with error details.
 * 
 * @author Uthsorgo Team
 */
@RestControllerAdvice
@Slf4j
public class GlobalExceptionHandler {

        /**
         * Handle validation errors.
         */
        @ExceptionHandler(MethodArgumentNotValidException.class)
        public ResponseEntity<ErrorResponse> handleValidationExceptions(
                        MethodArgumentNotValidException ex, WebRequest request) {

                Map<String, String> errors = new HashMap<>();
                ex.getBindingResult().getAllErrors().forEach((error) -> {
                        String fieldName = ((FieldError) error).getField();
                        String errorMessage = error.getDefaultMessage();
                        errors.put(fieldName, errorMessage);
                });

                ErrorResponse errorResponse = ErrorResponse.builder()
                                .timestamp(Instant.now())
                                .status(HttpStatus.BAD_REQUEST.value())
                                .error("Validation Failed")
                                .message("Invalid input data")
                                .path(request.getDescription(false).replace("uri=", ""))
                                .validationErrors(errors)
                                .build();

                log.warn("Validation error: {}", errors);
                return ResponseEntity.badRequest().body(errorResponse);
        }

        /**
         * Handle illegal argument exceptions.
         */
        @ExceptionHandler(IllegalArgumentException.class)
        public ResponseEntity<ErrorResponse> handleIllegalArgumentException(
                        IllegalArgumentException ex, WebRequest request) {

                ErrorResponse errorResponse = ErrorResponse.builder()
                                .timestamp(Instant.now())
                                .status(HttpStatus.BAD_REQUEST.value())
                                .error("Bad Request")
                                .message(ex.getMessage())
                                .path(request.getDescription(false).replace("uri=", ""))
                                .build();

                log.warn("Illegal argument: {}", ex.getMessage());
                return ResponseEntity.badRequest().body(errorResponse);
        }

        /**
         * Handle authentication exceptions.
         */
        @ExceptionHandler({ BadCredentialsException.class, UsernameNotFoundException.class })
        public ResponseEntity<ErrorResponse> handleAuthenticationException(
                        Exception ex, WebRequest request) {

                ErrorResponse errorResponse = ErrorResponse.builder()
                                .timestamp(Instant.now())
                                .status(HttpStatus.UNAUTHORIZED.value())
                                .error("Unauthorized")
                                .message("Authentication failed")
                                .path(request.getDescription(false).replace("uri=", ""))
                                .build();

                log.warn("Authentication failed: {}", ex.getMessage());
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(errorResponse);
        }

        /**
         * Handle access denied exceptions.
         */
        @ExceptionHandler(AccessDeniedException.class)
        public ResponseEntity<ErrorResponse> handleAccessDeniedException(
                        AccessDeniedException ex, WebRequest request) {

                ErrorResponse errorResponse = ErrorResponse.builder()
                                .timestamp(Instant.now())
                                .status(HttpStatus.FORBIDDEN.value())
                                .error("Forbidden")
                                .message("Access denied")
                                .path(request.getDescription(false).replace("uri=", ""))
                                .build();

                log.warn("Access denied: {}", ex.getMessage());
                return ResponseEntity.status(HttpStatus.FORBIDDEN).body(errorResponse);
        }

        /**
         * Handle runtime exceptions.
         */
        @ExceptionHandler(RuntimeException.class)
        public ResponseEntity<ErrorResponse> handleRuntimeException(
                        RuntimeException ex, WebRequest request) {

                ErrorResponse errorResponse = ErrorResponse.builder()
                                .timestamp(Instant.now())
                                .status(HttpStatus.INTERNAL_SERVER_ERROR.value())
                                .error("Internal Server Error")
                                .message("An unexpected error occurred: " + ex.getMessage())
                                .path(request.getDescription(false).replace("uri=", ""))
                                .build();

                log.error("Runtime exception: ", ex);
                return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(errorResponse);
        }

        /**
         * Handle async timeout exceptions (e.g., long-lived SSE connections).
         * Return 204 No Content to avoid content negotiation issues when the
         * connection naturally times out.
         */
        @ExceptionHandler(AsyncRequestTimeoutException.class)
        public ResponseEntity<Void> handleAsyncTimeout(AsyncRequestTimeoutException ex) {
                return ResponseEntity.noContent().build();
        }

        /**
         * Handle IOException, particularly broken pipe exceptions from SSE client
         * disconnects.
         * When a client disconnects from an SSE stream, the server gets a broken pipe
         * exception
         * when trying to write to the closed connection. This is normal behavior, not
         * an error.
         */
        @ExceptionHandler(IOException.class)
        public ResponseEntity<ErrorResponse> handleIOException(
                        IOException ex, HttpServletRequest request) {

                String rootCause = ExceptionUtils.getRootCauseMessage(ex);

                // Check if it's a broken pipe exception (client disconnect)
                if (StringUtils.containsIgnoreCase(rootCause, "Broken pipe") ||
                                StringUtils.containsIgnoreCase(rootCause, "Connection reset") ||
                                StringUtils.containsIgnoreCase(ex.getMessage(), "Broken pipe")) {

                        // Log as debug level since this is expected behavior for SSE client disconnects
                        log.debug("Client disconnected from SSE stream: {}", request.getRequestURI());

                        // Return null to tell Spring the connection is broken and don't send any
                        // response
                        return null;
                }

                // For other IO exceptions, handle normally
                ErrorResponse errorResponse = ErrorResponse.builder()
                                .timestamp(Instant.now())
                                .status(HttpStatus.INTERNAL_SERVER_ERROR.value())
                                .error("IO Error")
                                .message("An I/O error occurred")
                                .path(request.getRequestURI())
                                .build();

                log.error("IO exception: ", ex);
                return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(errorResponse);
        }

        /**
         * Handle all other exceptions.
         */
        @ExceptionHandler(Exception.class)
        public ResponseEntity<ErrorResponse> handleGlobalException(
                        Exception ex, WebRequest request) {

                ErrorResponse errorResponse = ErrorResponse.builder()
                                .timestamp(Instant.now())
                                .status(HttpStatus.INTERNAL_SERVER_ERROR.value())
                                .error("Internal Server Error")
                                .message("An unexpected error occurred")
                                .path(request.getDescription(false).replace("uri=", ""))
                                .build();

                log.error("Unexpected exception: ", ex);
                return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(errorResponse);
        }

        /**
         * Handle 404 - No resource (controller or static) found.
         */
        @ExceptionHandler(NoResourceFoundException.class)
        public ResponseEntity<ErrorResponse> handleNoResourceFound(
                        NoResourceFoundException ex, WebRequest request) {

                ErrorResponse errorResponse = ErrorResponse.builder()
                                .timestamp(Instant.now())
                                .status(HttpStatus.NOT_FOUND.value())
                                .error("Not Found")
                                .message(ex.getMessage())
                                .path(request.getDescription(false).replace("uri=", ""))
                                .build();

                log.warn("Resource not found: {}", errorResponse.getPath());
                return ResponseEntity.status(HttpStatus.NOT_FOUND).body(errorResponse);
        }
}
