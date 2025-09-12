package com.uthsorgo.provider.controller;

import com.uthsorgo.provider.dto.ProviderResponse;
import com.uthsorgo.provider.dto.ProviderSearchRequest;
import com.uthsorgo.provider.dto.ProviderUnavailableRequest;
import com.uthsorgo.provider.dto.ProviderWeeklyScheduleRequest;
import com.uthsorgo.entity.ProviderUnavailable;
import com.uthsorgo.entity.ProviderWeeklySchedule;
import com.uthsorgo.service.AppointmentService;
import com.uthsorgo.user.ProviderUser;
import com.uthsorgo.user.enums.UserRole;
import com.uthsorgo.user.repository.ProviderUserRepository;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/v1/providers")
@RequiredArgsConstructor
@Tag(name = "Providers", description = "APIs for provider directory and availability")
public class ProviderController {

    private final ProviderUserRepository providerRepo;
    private final AppointmentService appointmentService;

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('PROVIDER','ADMIN')")
    @Operation(summary = "Get provider by ID")
    public ResponseEntity<ProviderResponse> getById(@PathVariable UUID id) {
        return providerRepo.findById(id)
                .filter(ProviderUser::isActive)
                .map(this::toResponse)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('PROVIDER','ADMIN')")
    @Operation(summary = "Search/list active providers")
    public ResponseEntity<Page<ProviderResponse>> search(
            @Valid ProviderSearchRequest req) {
        int page = req.getPage() != null ? req.getPage() : 0;
        int size = req.getSize() != null ? req.getSize() : 20;
        Pageable pageable = PageRequest.of(page, size);

        Page<ProviderUser> result;
        if (req.getQ() != null && !req.getQ().isEmpty()) {
            result = providerRepo.searchProviders(req.getQ(), pageable);
        } else if (req.getSpecialization() != null && !req.getSpecialization().isEmpty()) {
            result = providerRepo.findBySpecializationIgnoreCaseAndIsActiveTrue(req.getSpecialization(), pageable);
        } else {
            result = providerRepo.findByIsActiveTrue(pageable);
        }

        Page<ProviderResponse> mapped = result.map(this::toResponse);
        return ResponseEntity.ok(mapped);
    }

    private ProviderResponse toResponse(ProviderUser p) {
        return ProviderResponse.builder()
                .id(p.getId())
                .email(p.getEmail())
                .name(p.getName())
                .phone(p.getPhone())
                .specialization(p.getSpecialization())
                .licenseNumber(p.getLicenseNumber())
                .location(p.getLocation())
                .experienceYears(p.getExperienceYears())
                .verified(p.isVerified())
                .build();
    }

    @PostMapping("/{providerId}/schedules")
    @PreAuthorize("hasAnyRole('PROVIDER','ADMIN')")
    @Operation(summary = "Add weekly schedule entry for provider")
    public ResponseEntity<Void> addSchedule(@PathVariable UUID providerId,
            @Valid @RequestBody ProviderWeeklyScheduleRequest req) {
        ProviderUser provider = providerRepo.findById(providerId)
                .orElseThrow(() -> new IllegalArgumentException("Provider not found"));
        ProviderWeeklySchedule schedule = ProviderWeeklySchedule.builder()
                .provider(provider)
                .dayOfWeek(req.getDayOfWeek())
                .startTime(req.getStartTime())
                .endTime(req.getEndTime())
                .slotDurationMinutes(req.getSlotDurationMinutes() != null ? req.getSlotDurationMinutes() : 30)
                .build();
        appointmentService.createWeeklySchedule(schedule);
        return ResponseEntity.ok().build();
    }

    @PostMapping("/{providerId}/unavailable")
    @PreAuthorize("hasAnyRole('PROVIDER','ADMIN')")
    @Operation(summary = "Mark provider as unavailable")
    public ResponseEntity<Void> addUnavailability(@PathVariable UUID providerId,
            @Valid @RequestBody ProviderUnavailableRequest req) {
        ProviderUser provider = providerRepo.findById(providerId)
                .orElseThrow(() -> new IllegalArgumentException("Provider not found"));
        ProviderUnavailable u = ProviderUnavailable.builder()
                .provider(provider)
                .unavailableDate(req.getUnavailableDate())
                .startTime(req.getStartTime())
                .endTime(req.getEndTime())
                .reason(req.getReason())
                .build();
        appointmentService.createUnavailability(u);
        return ResponseEntity.ok().build();
    }
}
