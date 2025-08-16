package com.uthsorgo.auth.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotBlank;
import lombok.Data;

/**
 * Request DTO for refreshing JWT access token.
 * 
 * This DTO contains the refresh token required to generate
 * a new access token.
 * 
 * @author Uthsorgo Team
 */
@Data
@Schema(description = "Request object for refreshing access token")
public class RefreshTokenRequest {

    @NotBlank(message = "Refresh token is required")
    @Schema(description = "JWT refresh token", example = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...")
    private String refreshToken;
}
