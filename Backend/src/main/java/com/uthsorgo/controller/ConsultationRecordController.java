package com.uthsorgo.controller;

import com.uthsorgo.entity.Appointment;
import com.uthsorgo.entity.ConsultationRecord;
import com.uthsorgo.service.AppointmentService;
import com.uthsorgo.service.MedicationService;
import com.uthsorgo.service.ConsultationService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.transaction.annotation.Transactional;
import com.fasterxml.jackson.annotation.JsonAlias;

import java.time.Instant;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

@RestController
@RequestMapping("/consultation-records")
@RequiredArgsConstructor
@Tag(name = "Consultation Records", description = "Create and update consultation records")
public class ConsultationRecordController {

    private final ConsultationService consultationService;
    private final AppointmentService appointmentService;
    private final com.fasterxml.jackson.databind.ObjectMapper objectMapper;
    private final MedicationService medicationService;

    @GetMapping("/by-appointment/{appointmentId}")
    @PreAuthorize("permitAll()")
    @Operation(summary = "Get consultation record by appointment id (if exists)")
    public ResponseEntity<ConsultationRecord> getByAppointment(@PathVariable UUID appointmentId) {
        Optional<ConsultationRecord> found = consultationService.getConsultationByAppointment(appointmentId);
        return found.map(ResponseEntity::ok).orElse(ResponseEntity.noContent().build());
    }

    @GetMapping("/{id}/complete")
    @PreAuthorize("permitAll()")
    @Operation(summary = "Get complete consultation data by consultation id")
    @Transactional(readOnly = true)
    public ResponseEntity<CompleteResponse> getCompleteById(@PathVariable UUID id) {
        ConsultationRecord rec = consultationService.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Consultation record not found"));
        Appointment appt = rec.getAppointment() != null
                ? appointmentService.findById(rec.getAppointment().getId()).orElse(rec.getAppointment())
                : null;
        java.util.List<com.uthsorgo.entity.PatientMedication> meds = appt != null && appt.getPatient() != null
                ? medicationService.getCurrentlyActiveMedications(appt.getPatient().getId())
                : java.util.List.of();
        CompleteResponse resp = CompleteResponse.from(rec, appt, meds);
        return ResponseEntity.ok(resp);
    }

    @GetMapping("/by-appointment/{appointmentId}/complete")
    @PreAuthorize("permitAll()")
    @Operation(summary = "Get complete consultation data by appointment id (if exists)")
    @Transactional(readOnly = true)
    public ResponseEntity<CompleteResponse> getCompleteByAppointment(@PathVariable UUID appointmentId) {
        Optional<ConsultationRecord> found = consultationService.getConsultationByAppointment(appointmentId);
        if (found.isEmpty()) {
            return ResponseEntity.noContent().build();
        }
        ConsultationRecord rec = found.get();
        Appointment appt = appointmentService.findById(appointmentId).orElse(rec.getAppointment());
        java.util.List<com.uthsorgo.entity.PatientMedication> meds = appt != null && appt.getPatient() != null
                ? medicationService.getCurrentlyActiveMedications(appt.getPatient().getId())
                : java.util.List.of();
        CompleteResponse resp = CompleteResponse.from(rec, appt, meds);
        return ResponseEntity.ok(resp);
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('PROVIDER','ADMIN')")
    @Operation(summary = "Create a consultation record")
    public ResponseEntity<ConsultationRecord> create(@Valid @RequestBody CreateRequest req) {
        UUID apptId = req.appointmentId();
        if (apptId == null) {
            throw new IllegalArgumentException("appointmentId is required");
        }
        // Guard: if a consultation already exists for this appointment, return it
        // instead of creating a duplicate
        Optional<ConsultationRecord> existing = consultationService.getConsultationByAppointment(apptId);
        if (existing.isPresent()) {
            return ResponseEntity.ok(existing.get());
        }
        Appointment appt = appointmentService.findById(apptId)
                .orElseThrow(() -> new IllegalArgumentException("Appointment not found"));
        ConsultationRecord rec = ConsultationRecord.builder()
                .appointment(appt)
                .patient(appt.getPatient())
                .provider(appt.getProvider())
                .consultationNotes(req.consultationNotes())
                .chiefComplaint(req.chiefComplaint())
                .historyPresentIllness(req.historyPresentIllness())
                .physicalExamination(req.physicalExamination())
                .assessment(req.assessment())
                .plan(req.plan())
                .prescription(req.prescription() instanceof String s ? s
                        : req.prescription() != null ? writeJson(req.prescription()) : null)
                .followUpInstructions(req.followUpInstructions())
                .durationMinutes(req.durationMinutes())
                .vitalSigns(req.vitalSigns())
                .diagnosticResults(req.diagnosticResults())
                .build();
        ConsultationRecord saved = consultationService.createConsultation(rec);
        // Link back to appointment so future openings reuse the same record
        try {
            appt.setRelatedConsultationId(saved.getId());
            appointmentService.updateAppointment(appt);
        } catch (Exception ignored) {
        }
        return ResponseEntity.ok(saved);
    }

    @PatchMapping("/{id}")
    @PreAuthorize("permitAll()")
    @Operation(summary = "Update a consultation record")
    public ResponseEntity<ConsultationRecord> update(@PathVariable UUID id, @RequestBody UpdateRequest req) {
        ConsultationRecord rec = consultationService.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Consultation record not found"));
        if (req.consultationStart() != null)
            rec.setConsultationStart(req.consultationStart());
        if (req.consultationEnd() != null)
            rec.setConsultationEnd(req.consultationEnd());
        if (req.consultationNotes() != null)
            rec.setConsultationNotes(req.consultationNotes());
        if (req.providerNotes() != null)
            rec.setProviderNotes(req.providerNotes());
        if (req.chiefComplaint() != null)
            rec.setChiefComplaint(req.chiefComplaint());
        if (req.historyPresentIllness() != null)
            rec.setHistoryPresentIllness(req.historyPresentIllness());
        if (req.physicalExamination() != null)
            rec.setPhysicalExamination(req.physicalExamination());
        if (req.assessment() != null)
            rec.setAssessment(req.assessment());
        if (req.plan() != null)
            rec.setPlan(req.plan());
        if (req.prescription() != null) {
            rec.setPrescription(req.prescription() instanceof String s ? s : writeJson(req.prescription()));
        }
        if (req.followUpInstructions() != null)
            rec.setFollowUpInstructions(req.followUpInstructions());
        if (req.durationMinutes() != null)
            rec.setDurationMinutes(req.durationMinutes());
        if (req.vitalSigns() != null)
            rec.setVitalSigns(req.vitalSigns());
        if (req.diagnosticResults() != null)
            rec.setDiagnosticResults(req.diagnosticResults());
        if (req.followUpRequired() != null)
            rec.setFollowUpRequired(req.followUpRequired());
        if (req.nextAppointmentRecommended() != null)
            rec.setNextAppointmentRecommended(req.nextAppointmentRecommended());
        ConsultationRecord saved = consultationService.updateConsultation(rec);
        return ResponseEntity.ok(saved);
    }

    @GetMapping("/by-patient/{patientId}")
    @PreAuthorize("permitAll()")
    @Operation(summary = "Get consultations by patient ID")
    @Transactional(readOnly = true)
    public ResponseEntity<java.util.List<ConsultationDTO>> getByPatient(@PathVariable UUID patientId) {
        java.util.List<ConsultationDTO> result = consultationService
                .getPatientConsultations(patientId)
                .stream()
                .map(ConsultationDTO::from)
                .toList();
        return ResponseEntity.ok(result);
    }

    @GetMapping("/by-provider/{providerId}")
    @PreAuthorize("permitAll()")
    @Operation(summary = "Get consultations by provider ID")
    @Transactional(readOnly = true)
    public ResponseEntity<java.util.List<ConsultationDTO>> getByProvider(@PathVariable UUID providerId) {
        java.util.List<ConsultationDTO> result = consultationService
                .getProviderConsultations(providerId)
                .stream()
                .map(ConsultationDTO::from)
                .toList();
        return ResponseEntity.ok(result);
    }

    @GetMapping("/history/patient/{patientId}")
    @PreAuthorize("permitAll()")
    @Operation(summary = "Get patient consultation history within last N days")
    @Transactional(readOnly = true)
    public ResponseEntity<java.util.List<ConsultationDTO>> getPatientHistory(@PathVariable UUID patientId,
            @RequestParam(name = "days", required = false, defaultValue = "30") int days) {
        Instant since = Instant.now().minus(days, ChronoUnit.DAYS);
        java.util.List<ConsultationDTO> filtered = consultationService.getPatientConsultations(patientId).stream()
                .filter(c -> c.getCreatedAt() != null && !c.getCreatedAt().isBefore(since))
                .map(ConsultationDTO::from)
                .toList();
        return ResponseEntity.ok(filtered);
    }

    @GetMapping("/history/provider/{providerId}")
    @PreAuthorize("permitAll()")
    @Operation(summary = "Get provider consultation history within last N days")
    @Transactional(readOnly = true)
    public ResponseEntity<java.util.List<ConsultationDTO>> getProviderHistory(@PathVariable UUID providerId,
            @RequestParam(name = "days", required = false, defaultValue = "30") int days) {
        Instant since = Instant.now().minus(days, ChronoUnit.DAYS);
        java.util.List<ConsultationDTO> filtered = consultationService.getProviderConsultations(providerId).stream()
                .filter(c -> c.getCreatedAt() != null && !c.getCreatedAt().isBefore(since))
                .map(ConsultationDTO::from)
                .toList();
        return ResponseEntity.ok(filtered);
    }

    @PatchMapping("/{id}/start")
    @PreAuthorize("hasAnyRole('PROVIDER','ADMIN')")
    @Operation(summary = "Set consultation start time")
    public ResponseEntity<ConsultationRecord> setStart(@PathVariable UUID id, @RequestBody StartEndRequest body) {
        ConsultationRecord rec = consultationService.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Consultation record not found"));
        rec.setConsultationStart(body.timestamp());
        ConsultationRecord saved = consultationService.updateConsultation(rec);
        return ResponseEntity.ok(saved);
    }

    @PatchMapping("/{id}/end")
    @PreAuthorize("hasAnyRole('PROVIDER','ADMIN')")
    @Operation(summary = "Set consultation end time")
    public ResponseEntity<ConsultationRecord> setEnd(@PathVariable UUID id, @RequestBody StartEndRequest body) {
        ConsultationRecord rec = consultationService.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Consultation record not found"));
        rec.setConsultationEnd(body.timestamp());
        if (rec.getConsultationStart() != null && body.timestamp() != null) {
            long minutes = ChronoUnit.MINUTES.between(rec.getConsultationStart(), body.timestamp());
            rec.setDurationMinutes((int) Math.max(minutes, 0));
        }
        ConsultationRecord saved = consultationService.updateConsultation(rec);
        return ResponseEntity.ok(saved);
    }

    @PatchMapping("/{id}/follow-up")
    @PreAuthorize("hasAnyRole('PROVIDER','ADMIN')")
    @Operation(summary = "Update follow-up requirements")
    public ResponseEntity<ConsultationRecord> setFollowUp(@PathVariable UUID id, @RequestBody FollowUpRequest body) {
        ConsultationRecord rec = consultationService.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Consultation record not found"));
        if (body.followUpRequired() != null)
            rec.setFollowUpRequired(body.followUpRequired());
        if (body.nextAppointmentRecommended() != null)
            rec.setNextAppointmentRecommended(body.nextAppointmentRecommended());
        if (body.followUpInstructions() != null)
            rec.setFollowUpInstructions(body.followUpInstructions());
        ConsultationRecord saved = consultationService.updateConsultation(rec);
        return ResponseEntity.ok(saved);
    }

    public record CreateRequest(
            @NotNull UUID appointmentId,

            String consultationNotes,
            String chiefComplaint,
            String historyPresentIllness,
            String physicalExamination,
            String assessment,
            String plan,
            Object prescription,
            String followUpInstructions,
            Integer durationMinutes,
            Map<String, Object> vitalSigns,
            Map<String, Object> diagnosticResults) {
    }

    public record UpdateRequest(
            Instant consultationStart,
            Instant consultationEnd,
            String consultationNotes,
            String providerNotes,
            String chiefComplaint,
            String historyPresentIllness,
            String physicalExamination,
            String assessment,
            String plan,
            Object prescription,
            String followUpInstructions,
            Integer durationMinutes,
            Map<String, Object> vitalSigns,
            Map<String, Object> diagnosticResults,
            Boolean followUpRequired,
            LocalDate nextAppointmentRecommended) {
    }

    public record StartEndRequest(Instant timestamp) {
    }

    public record FollowUpRequest(
            @JsonAlias( {
                    "follow_up_required", "followUpRequired" }) Boolean followUpRequired,
            @JsonAlias({ "next_appointment_recommended",
                    "nextAppointmentRecommended" }) LocalDate nextAppointmentRecommended,
            @JsonAlias({ "follow_up_instructions", "followUpInstructions" }) String followUpInstructions){
    }

    private String writeJson(Object value) {
        try {
            return objectMapper.writeValueAsString(value);
        } catch (Exception e) {
            throw new IllegalArgumentException("Invalid JSON for prescription", e);
        }
    }

    public record CompleteResponse(
            ConsultationDTO consultation,
            AppointmentDTO appointment,
            PatientDTO patient,
            ProviderDTO provider) {

        public static CompleteResponse from(ConsultationRecord rec, Appointment appt,
                java.util.List<com.uthsorgo.entity.PatientMedication> medications) {
            ConsultationDTO c = ConsultationDTO.from(rec, appt);
            AppointmentDTO a = appt != null ? AppointmentDTO.from(appt) : null;
            PatientDTO p = appt != null && appt.getPatient() != null ? PatientDTO.from(appt.getPatient(), medications)
                    : null;
            ProviderDTO d = appt != null && appt.getProvider() != null ? ProviderDTO.from(appt.getProvider()) : null;
            return new CompleteResponse(c, a, p, d);
        }
    }

    public record ConsultationDTO(
            UUID id,
            UUID appointmentId,
            UUID patientId,
            UUID providerId,
            String consultationNotes,
            String chiefComplaint,
            String historyPresentIllness,
            String physicalExamination,
            String assessment,
            String plan,
            String prescription,
            String followUpInstructions,
            Integer durationMinutes,
            Map<String, Object> vitalSigns,
            Map<String, Object> diagnosticResults,
            Instant consultationStart,
            Instant consultationEnd,
            Map<String, Object> transcript,
            String providerNotes,
            Boolean followUpRequired,
            LocalDate nextAppointmentRecommended,
            Instant createdAt) {
        public static ConsultationDTO from(ConsultationRecord rec) {
            return new ConsultationDTO(
                    rec.getId(),
                    rec.getAppointment() != null ? rec.getAppointment().getId() : null,
                    rec.getPatient() != null ? rec.getPatient().getId() : null,
                    rec.getProvider() != null ? rec.getProvider().getId() : null,
                    rec.getConsultationNotes(),
                    rec.getChiefComplaint(),
                    rec.getHistoryPresentIllness(),
                    rec.getPhysicalExamination(),
                    rec.getAssessment(),
                    rec.getPlan(),
                    rec.getPrescription(),
                    rec.getFollowUpInstructions(),
                    rec.getDurationMinutes(),
                    rec.getVitalSigns(),
                    rec.getDiagnosticResults(),
                    rec.getConsultationStart(),
                    rec.getConsultationEnd(),
                    rec.getTranscript(),
                    rec.getProviderNotes(),
                    rec.getFollowUpRequired(),
                    rec.getNextAppointmentRecommended(),
                    rec.getCreatedAt());
        }

        public static ConsultationDTO from(ConsultationRecord rec, Appointment appt) {
            return new ConsultationDTO(
                    rec.getId(),
                    appt != null ? appt.getId() : (rec.getAppointment() != null ? rec.getAppointment().getId() : null),
                    appt != null && appt.getPatient() != null ? appt.getPatient().getId()
                            : (rec.getPatient() != null ? rec.getPatient().getId() : null),
                    appt != null && appt.getProvider() != null ? appt.getProvider().getId()
                            : (rec.getProvider() != null ? rec.getProvider().getId() : null),
                    rec.getConsultationNotes(),
                    rec.getChiefComplaint(),
                    rec.getHistoryPresentIllness(),
                    rec.getPhysicalExamination(),
                    rec.getAssessment(),
                    rec.getPlan(),
                    rec.getPrescription(),
                    rec.getFollowUpInstructions(),
                    rec.getDurationMinutes(),
                    rec.getVitalSigns(),
                    rec.getDiagnosticResults(),
                    rec.getConsultationStart(),
                    rec.getConsultationEnd(),
                    rec.getTranscript(),
                    rec.getProviderNotes(),
                    rec.getFollowUpRequired(),
                    rec.getNextAppointmentRecommended(),
                    rec.getCreatedAt());
        }
    }

    public record AppointmentDTO(
            UUID id,
            UUID patientId,
            String patientName,
            UUID providerId,
            java.time.LocalDate appointmentDate,
            java.time.LocalTime startTime,
            Integer durationMinutes,
            com.uthsorgo.entity.enums.ConsultationType consultationType,
            com.uthsorgo.entity.enums.AppointmentStatus status,
            com.uthsorgo.entity.enums.UrgencyLevel urgencyLevel,
            String notes,
            String videoRoom,
            Instant createdAt) {
        public static AppointmentDTO from(Appointment a) {
            return new AppointmentDTO(
                    a.getId(),
                    a.getPatient() != null ? a.getPatient().getId() : null,
                    a.getPatient() != null ? a.getPatient().getName() : null,
                    a.getProvider() != null ? a.getProvider().getId() : null,
                    a.getAppointmentDate(),
                    a.getStartTime(),
                    a.getDurationMinutes(),
                    a.getConsultationType(),
                    a.getStatus(),
                    a.getUrgencyLevel(),
                    a.getNotes(),
                    a.getVideoRoom(),
                    a.getCreatedAt());
        }
    }

    public record PatientDTO(
            UUID id,
            String firstName,
            String lastName,
            String email,
            String phoneNumber,
            java.time.LocalDate dateOfBirth,
            String gender,
            String address,
            java.util.List<String> allergies,
            java.util.List<MedicationDTO> currentMedications) {
        public static PatientDTO from(com.uthsorgo.user.PatientUser p,
                java.util.List<com.uthsorgo.entity.PatientMedication> meds) {
            String name = p.getName();
            String first = name != null ? name.split(" ", 2)[0] : null;
            String last = name != null && name.contains(" ") ? name.split(" ", 2)[1] : null;
            java.util.List<MedicationDTO> mapped = meds == null ? java.util.List.of()
                    : meds.stream().map(MedicationDTO::from).toList();
            String gender = p.getGender() != null ? p.getGender().name() : null;
            return new PatientDTO(p.getId(), first, last, p.getEmail(), p.getPhone(), p.getDateOfBirth(), gender,
                    p.getAddress(), p.getAllergies(), mapped);
        }
    }

    public record ProviderDTO(
            UUID id,
            String firstName,
            String lastName,
            String email,
            String phoneNumber,
            String specialization,
            String licenseNumber) {
        public static ProviderDTO from(com.uthsorgo.user.ProviderUser d) {
            String name = d.getName();
            String first = name != null ? name.split(" ", 2)[0] : null;
            String last = name != null && name.contains(" ") ? name.split(" ", 2)[1] : null;
            return new ProviderDTO(d.getId(), first, last, d.getEmail(), d.getPhone(), d.getSpecialization(),
                    d.getLicenseNumber());
        }
    }

    public record MedicationDTO(
            UUID id,
            String medicationName,
            String dosage,
            String frequency,
            java.time.LocalDate startDate,
            java.time.LocalDate endDate,
            Boolean isActive,
            String notes) {
        public static MedicationDTO from(com.uthsorgo.entity.PatientMedication m) {
            return new MedicationDTO(
                    m.getId(),
                    m.getMedicationName(),
                    m.getDosage(),
                    m.getFrequency(),
                    m.getStartDate(),
                    m.getEndDate(),
                    m.getIsActive(),
                    m.getNotes());
        }
    }
}
