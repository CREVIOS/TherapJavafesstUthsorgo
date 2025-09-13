package com.uthsorgo.appointment.controller;

import com.uthsorgo.appointment.dto.AppointmentRequest;
import com.uthsorgo.appointment.dto.AppointmentResponse;
import com.uthsorgo.appointment.dto.AppointmentWithPatientResponse;
import com.uthsorgo.entity.Appointment;
import com.uthsorgo.service.AppointmentService;
import com.uthsorgo.user.PatientUser;
import com.uthsorgo.user.ProviderUser;
import com.uthsorgo.user.repository.PatientUserRepository;
import com.uthsorgo.user.repository.ProviderUserRepository;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/appointments")
@RequiredArgsConstructor
@Tag(name = "Appointments", description = "APIs for scheduling and managing appointments")
public class AppointmentController {

    private final AppointmentService appointmentService;
    private final PatientUserRepository patientRepo;
    private final ProviderUserRepository providerRepo;

    @PostMapping
    @PreAuthorize("hasAnyRole('PATIENT','ADMIN')")
    @Operation(summary = "Create an appointment")
    public ResponseEntity<AppointmentResponse> create(@Valid @RequestBody AppointmentRequest req) {
        PatientUser patient = patientRepo.findById(req.getPatientId())
                .orElseThrow(() -> new IllegalArgumentException("Patient not found"));
        ProviderUser provider = providerRepo.findById(req.getProviderId())
                .orElseThrow(() -> new IllegalArgumentException("Provider not found"));

        Appointment appointment = Appointment.builder()
                .patient(patient)
                .provider(provider)
                .appointmentDate(req.getAppointmentDate())
                .startTime(req.getStartTime())
                .durationMinutes(req.getDurationMinutes() != null ? req.getDurationMinutes() : 30)
                .consultationType(req.getConsultationType() != null ? req.getConsultationType()
                        : com.uthsorgo.entity.enums.ConsultationType.VIDEO)
                .urgencyLevel(req.getUrgencyLevel() != null ? req.getUrgencyLevel()
                        : com.uthsorgo.entity.enums.UrgencyLevel.LOW)
                .notes(req.getNotes())
                .build();

        Appointment saved = appointmentService.createAppointment(appointment);
        return ResponseEntity.status(HttpStatus.CREATED).body(toResponse(saved));
    }

    @GetMapping("/patient/{patientId}/upcoming")
    @PreAuthorize("permitAll()")
    @Operation(summary = "List upcoming appointments for a patient")
    public ResponseEntity<List<AppointmentResponse>> upcomingForPatient(@PathVariable UUID patientId) {
        List<AppointmentResponse> list = appointmentService.getUpcomingPatientAppointments(patientId)
                .stream().map(this::toResponse).collect(Collectors.toList());
        return ResponseEntity.ok(list);
    }

    @GetMapping("/provider/{providerId}/upcoming")
    @PreAuthorize("permitAll()")
    @Operation(summary = "List upcoming appointments for a provider")
    public ResponseEntity<List<AppointmentResponse>> upcomingForProvider(@PathVariable UUID providerId) {
        List<AppointmentResponse> list = appointmentService.getUpcomingProviderAppointments(providerId)
                .stream().map(this::toResponse).collect(Collectors.toList());
        return ResponseEntity.ok(list);
    }

    @GetMapping("/provider/{providerId}/all")
    @PreAuthorize("permitAll()")
    @Operation(summary = "List all appointments for a provider with patient names")
    public ResponseEntity<List<AppointmentWithPatientResponse>> allForProvider(@PathVariable UUID providerId) {
        List<AppointmentWithPatientResponse> list = appointmentService.getAllProviderAppointments(providerId)
                .stream().map(this::toResponseWithPatient).collect(Collectors.toList());
        return ResponseEntity.ok(list);
    }

    @PostMapping("/{id}/confirm")
    @PreAuthorize("hasAnyRole('PROVIDER','ADMIN')")
    @Operation(summary = "Confirm an appointment")
    public ResponseEntity<Void> confirm(@PathVariable UUID id) {
        appointmentService.confirmAppointment(id);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/{id}/cancel")
    @PreAuthorize("hasAnyRole('PATIENT','PROVIDER','ADMIN')")
    @Operation(summary = "Cancel an appointment")
    public ResponseEntity<Void> cancel(@PathVariable UUID id) {
        appointmentService.cancelAppointment(id);
        return ResponseEntity.noContent().build();
    }

    private AppointmentResponse toResponse(Appointment a) {
        return AppointmentResponse.builder()
                .id(a.getId())
                .patientId(a.getPatient().getId())
                .providerId(a.getProvider().getId())
                .appointmentDate(a.getAppointmentDate())
                .startTime(a.getStartTime())
                .durationMinutes(a.getDurationMinutes())
                .consultationType(a.getConsultationType())
                .status(a.getStatus())
                .urgencyLevel(a.getUrgencyLevel())
                .notes(a.getNotes())
                .build();
    }

    private AppointmentWithPatientResponse toResponseWithPatient(Appointment a) {
        return AppointmentWithPatientResponse.builder()
                .id(a.getId())
                .patientId(a.getPatient().getId())
                .patientName(a.getPatient().getName())
                .providerId(a.getProvider().getId())
                .appointmentDate(a.getAppointmentDate())
                .startTime(a.getStartTime())
                .durationMinutes(a.getDurationMinutes())
                .consultationType(a.getConsultationType())
                .status(a.getStatus())
                .urgencyLevel(a.getUrgencyLevel())
                .notes(a.getNotes())
                .build();
    }

    private AppointmentWithPatientResponse toResponseFromRawData(Object[] row, UUID providerId) {
        return AppointmentWithPatientResponse.builder()
                .id((UUID) row[0])
                .appointmentDate((java.time.LocalDate) row[1])
                .startTime((java.time.LocalTime) row[2])
                .durationMinutes((Integer) row[3])
                .consultationType((com.uthsorgo.entity.enums.ConsultationType) row[4])
                .status((com.uthsorgo.entity.enums.AppointmentStatus) row[5])
                .urgencyLevel((com.uthsorgo.entity.enums.UrgencyLevel) row[6])
                .notes((String) row[7])
                .patientId((UUID) row[8])
                .patientName((String) row[9])
                .providerId(providerId)
                .build();
    }
}
