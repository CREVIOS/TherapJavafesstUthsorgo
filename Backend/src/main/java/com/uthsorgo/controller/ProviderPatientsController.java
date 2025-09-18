package com.uthsorgo.controller;

import com.uthsorgo.provider.dto.ProviderPatientLatestAppointmentDto;
import com.uthsorgo.provider.dto.ProviderPatientRowDto;
import com.uthsorgo.repository.AppointmentRepository;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.sql.Date;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/provider-patients")
@Tag(name = "Provider Patients", description = "Patients associated with a provider by completed appointments")
public class ProviderPatientsController {

    private final AppointmentRepository appointmentRepository;

    public ProviderPatientsController(AppointmentRepository appointmentRepository) {
        this.appointmentRepository = appointmentRepository;
    }

    @GetMapping("/{providerId}/latest-completed")
    @PreAuthorize("permitAll()")
    @Operation(summary = "List tuples (patient_id, appointment_id) for active patients with latest COMPLETED appointment")
    public ResponseEntity<List<ProviderPatientLatestAppointmentDto>> listLatestCompletedTuples(
            @PathVariable UUID providerId) {
        List<Object[]> rows = appointmentRepository.findActivePatientsLatestCompleted(providerId);
        List<ProviderPatientLatestAppointmentDto> data = new ArrayList<>();
        for (Object[] r : rows) {
            data.add(new ProviderPatientLatestAppointmentDto((UUID) r[0], (UUID) r[1]));
        }
        return ResponseEntity.ok(data);
    }

    @GetMapping("/{providerId}/rows")
    @PreAuthorize("permitAll()")
    @Operation(summary = "List provider-facing patient rows including last completed visit info")
    public ResponseEntity<List<ProviderPatientRowDto>> listProviderPatientRows(@PathVariable UUID providerId) {
        List<Object[]> rows = appointmentRepository.findProviderPatientRows(providerId);
        List<ProviderPatientRowDto> data = new ArrayList<>();
        for (Object[] r : rows) {
            ProviderPatientRowDto dto = new ProviderPatientRowDto();
            dto.setPatientId((UUID) r[0]);
            dto.setPatientName((String) r[1]);
            dto.setAgeYears(r[2] != null ? ((Number) r[2]).intValue() : null);
            dto.setGender((String) r[3]);
            dto.setPhone((String) r[4]);
            dto.setEmail((String) r[5]);
            dto.setLastVisitDate(toLocalDate(r[6]));
            dto.setLastVisitStatus(r[7] != null ? r[7].toString() : null);
            dto.setActive(Boolean.TRUE.equals(r[8]));
            data.add(dto);
        }
        return ResponseEntity.ok(data);
    }

    private static LocalDate toLocalDate(Object o) {
        if (o == null) return null;
        if (o instanceof LocalDate) return (LocalDate) o;
        if (o instanceof Date) return ((Date) o).toLocalDate();
        return LocalDate.parse(o.toString());
    }
}


