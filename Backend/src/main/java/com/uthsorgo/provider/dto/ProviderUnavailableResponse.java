package com.uthsorgo.provider.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.UUID;

/**
 * DTO for returning ProviderUnavailable entity data safely without lazy loading issues.
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ProviderUnavailableResponse {
    private UUID id;
    
    private UUID providerId;
    
    private LocalDate unavailableDate;
    private LocalTime startTime;
    private LocalTime endTime;
    private String reason;
}
