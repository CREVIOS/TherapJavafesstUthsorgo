package com.uthsorgo.appointment.controller;

import com.uthsorgo.appointment.dto.AppointmentRequest;
import com.uthsorgo.appointment.dto.AppointmentResponse;
import com.uthsorgo.appointment.dto.AppointmentSlot;
import com.uthsorgo.appointment.dto.AppointmentWithPatientResponse;
import com.uthsorgo.appointment.dto.AvailableSlot;
import com.uthsorgo.appointment.dto.AppointmentWithProviderResponse;
import com.uthsorgo.appointment.mapper.AppointmentMapper;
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

import java.time.LocalDate;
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
        private final AppointmentMapper appointmentMapper;

        @PostMapping
        @PreAuthorize("hasAnyRole('PATIENT','ADMIN')")
        @Operation(summary = "Create an appointment")
        public ResponseEntity<AppointmentResponse> create(@Valid @RequestBody AppointmentRequest req) {
                PatientUser patient = patientRepo.findById(req.getPatientId())
                                .orElseThrow(() -> new IllegalArgumentException("Patient not found"));
                ProviderUser provider = providerRepo.findById(req.getProviderId())
                                .orElseThrow(() -> new IllegalArgumentException("Provider not found"));

                String randomRoom = "apt_" + java.util.UUID.randomUUID().toString().replace("-", "").substring(0, 10);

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
                                .videoRoom(randomRoom)
                                .relatedConsultationId(req.getRelatedConsultationId())
                                .build();

                Appointment saved = appointmentService.createAppointment(appointment);
                return ResponseEntity.status(HttpStatus.CREATED).body(appointmentMapper.toResponse(saved));
        }

        @GetMapping("/patient/{patientId}/upcoming")
        @PreAuthorize("permitAll()")
        @Operation(summary = "List upcoming appointments for a patient")
        public ResponseEntity<List<AppointmentResponse>> upcomingForPatient(@PathVariable UUID patientId) {
                List<AppointmentResponse> list = appointmentService.getUpcomingPatientAppointments(patientId)
                                .stream().map(appointmentMapper::toResponse).collect(Collectors.toList());
                return ResponseEntity.ok(list);
        }

        @GetMapping("/patient/{patientId}/all")
        @PreAuthorize("permitAll()")
        @Operation(summary = "List all appointments for a patient with provider names")
        public ResponseEntity<List<AppointmentWithProviderResponse>> allForPatient(@PathVariable UUID patientId) {
                List<AppointmentWithProviderResponse> list = appointmentService.getAllAppointmentsByPatient(patientId)
                                .stream().map(appointmentMapper::toResponseWithProvider).collect(Collectors.toList());
                return ResponseEntity.ok(list);
        }

        @GetMapping("/provider/{providerId}/upcoming")
        @PreAuthorize("permitAll()")
        @Operation(summary = "List upcoming appointments for a provider")
        public ResponseEntity<List<AppointmentResponse>> upcomingForProvider(@PathVariable UUID providerId) {
                List<AppointmentResponse> list = appointmentService.getUpcomingProviderAppointments(providerId)
                                .stream().map(appointmentMapper::toResponse).collect(Collectors.toList());
                return ResponseEntity.ok(list);
        }

        @GetMapping("/provider/{providerId}/all")
        @PreAuthorize("permitAll()")
        @Operation(summary = "List all appointments for a provider with patient names")
        public ResponseEntity<List<AppointmentWithPatientResponse>> allForProvider(@PathVariable UUID providerId) {
                List<AppointmentWithPatientResponse> list = appointmentService.getAllProviderAppointments(providerId)
                                .stream().map(appointmentMapper::toResponseWithPatient).collect(Collectors.toList());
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

        @GetMapping("/provider/{providerId}/date/{date}")
        @PreAuthorize("permitAll()")
        @Operation(summary = "Get appointments for a provider on a specific date")
        public ResponseEntity<List<AppointmentResponse>> getProviderAppointmentsByDate(
                        @PathVariable UUID providerId,
                        @PathVariable String date) {
                List<AppointmentResponse> appointments = appointmentService
                                .getProviderAppointmentsByDate(providerId, date)
                                .stream().map(appointmentMapper::toResponse).collect(Collectors.toList());
                return ResponseEntity.ok(appointments);
        }

        @GetMapping("/provider/{providerId}/availability/{date}")
        @PreAuthorize("permitAll()")
        @Operation(summary = "Get available time slots for a provider on a specific date")
        public ResponseEntity<List<AvailableSlot>> getAvailableTimeSlots(
                        @PathVariable UUID providerId,
                        @PathVariable String date) {
                List<AvailableSlot> timeSlots = appointmentService.getAvailableTimeSlots(providerId, date);
                return ResponseEntity.ok(timeSlots);
        }

        @GetMapping("/provider/{providerId}/slots/{date}")
        @PreAuthorize("permitAll()")
        @Operation(summary = "Get optimized appointment slots (start_time, duration) for a provider on a specific date")
        public ResponseEntity<List<AppointmentSlot>> getAppointmentSlots(
                        @PathVariable UUID providerId,
                        @PathVariable String date) {
                LocalDate targetDate = LocalDate.parse(date);
                List<AppointmentSlot> slots = appointmentService.getAppointmentSlots(providerId, targetDate);
                return ResponseEntity.ok(slots);
        }

        @GetMapping("/stats/today-count")
        @PreAuthorize("permitAll()")
        @Operation(summary = "Count of today's appointments (all providers)")
        public ResponseEntity<Long> countTodayAppointments() {
                long count = appointmentService.countAppointmentsForDate(LocalDate.now());
                return ResponseEntity.ok(count);
        }
}
