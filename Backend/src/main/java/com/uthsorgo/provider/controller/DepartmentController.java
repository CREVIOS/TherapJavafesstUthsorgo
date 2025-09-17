package com.uthsorgo.provider.controller;

import com.uthsorgo.provider.dto.ProviderResponse;
import com.uthsorgo.user.ProviderUser;
import com.uthsorgo.user.repository.ProviderUserRepository;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/departments")
@RequiredArgsConstructor
@Tag(name = "Departments", description = "Admin reporting: departments and provider listings")
public class DepartmentController {

    private final ProviderUserRepository providerRepo;

    @GetMapping
    @Operation(summary = "List distinct departments (specializations) with active providers")
    public ResponseEntity<List<String>> listDepartments() {
        List<String> specs = providerRepo.findDistinctActiveSpecializations();
        return ResponseEntity.ok(specs);
    }

    @GetMapping("/{specialization}/providers")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "List providers by specialization for admin")
    public ResponseEntity<List<ProviderResponse>> providersByDepartment(
            @PathVariable("specialization") String specialization) {
        List<ProviderResponse> result = providerRepo
                .findBySpecializationIgnoreCaseAndIsActiveTrue(specialization)
                .stream()
                .map(this::toResponse)
                .collect(Collectors.toList());
        return ResponseEntity.ok(result);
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
                .bio(p.getBio())
                .build();
    }
}
