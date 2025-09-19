package com.uthsorgo.service;

import com.uthsorgo.entity.EmergencyAlert;
import com.uthsorgo.entity.enums.UrgencyLevel;
import com.uthsorgo.repository.EmergencyAlertRepository;
import com.uthsorgo.user.PatientUser;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Transactional
public class EmergencyAlertService {

    private final EmergencyAlertRepository emergencyAlertRepository;
    private final NotificationService notificationService;

    public EmergencyAlert createAlert(EmergencyAlert alert) {
        EmergencyAlert savedAlert = emergencyAlertRepository.save(alert);

        if (savedAlert.isCritical()) {
            notificationService.sendCriticalEmergencyNotification(savedAlert);
        } else if (savedAlert.isHighPriority()) {
            notificationService.sendHighPriorityNotification(savedAlert);
        }

        return savedAlert;
    }

    public Optional<EmergencyAlert> findById(UUID id) {
        return emergencyAlertRepository.findById(id);
    }

    public List<EmergencyAlert> getActivePatientAlerts(PatientUser patient) {
        return emergencyAlertRepository.findByPatientAndIsResolvedFalse(patient);
    }

    public List<EmergencyAlert> getActivePatientAlerts(UUID patientId) {
        return emergencyAlertRepository.findByPatientIdAndIsResolvedFalse(patientId);
    }

    public List<EmergencyAlert> getActiveHighPriorityAlerts() {
        return emergencyAlertRepository.findActiveHighPriorityAlerts();
    }

    public List<EmergencyAlert> getActiveCriticalAlerts() {
        return emergencyAlertRepository.findByUrgencyLevelAndIsResolvedFalseOrderByCreatedAtDesc(
                UrgencyLevel.CRITICAL);
    }

    public List<EmergencyAlert> getRecentAlerts(int hours) {
        Instant since = Instant.now().minus(hours, ChronoUnit.HOURS);
        return emergencyAlertRepository.findActiveAlertsSince(since);
    }

    public EmergencyAlert updateAlert(EmergencyAlert alert) {
        return emergencyAlertRepository.save(alert);
    }

    public void resolveAlert(UUID alertId, String resolvedBy) {
        Optional<EmergencyAlert> alert = emergencyAlertRepository.findById(alertId);
        alert.ifPresent(a -> {
            a.resolve(resolvedBy);
            emergencyAlertRepository.save(a);
            notificationService.sendAlertResolvedNotification(a, resolvedBy);
        });
    }

    public EmergencyAlert createCriticalAlert(PatientUser patient, String alertType, String message) {
        EmergencyAlert alert = EmergencyAlert.builder()
                .patient(patient)
                .urgencyLevel(UrgencyLevel.CRITICAL)
                .alertType(alertType)
                .message(message)
                .severityLevel(5)
                .build();

        return createAlert(alert);
    }

    public EmergencyAlert createHighPriorityAlert(PatientUser patient, String alertType, String message) {
        EmergencyAlert alert = EmergencyAlert.builder()
                .patient(patient)
                .urgencyLevel(UrgencyLevel.HIGH)
                .alertType(alertType)
                .message(message)
                .severityLevel(4)
                .build();

        return createAlert(alert);
    }

    public void deleteAlert(UUID alertId) {
        emergencyAlertRepository.deleteById(alertId);
    }

    @Transactional(readOnly = true)
    public long countActiveAlertsForPatient(UUID patientId) {
        return emergencyAlertRepository.findByPatientIdAndIsResolvedFalse(patientId).size();
    }

    @Transactional(readOnly = true)
    public long countActiveCriticalAlerts() {
        // Use parameterized repository method to avoid enum literal issues
        return emergencyAlertRepository.countByUrgencyLevelAndResolvedAtIsNull(UrgencyLevel.CRITICAL);
    }

    /**
     * Get active emergency alert count.
     */
    @Transactional(readOnly = true)
    public long getActiveEmergencyAlertCount() {
        return emergencyAlertRepository.countByResolvedAtIsNull();
    }

    /**
     * Get emergency alert count for a specific date.
     */
    @Transactional(readOnly = true)
    public long getEmergencyAlertCountForDate(java.time.LocalDate date) {
        Instant startOfDay = date.atStartOfDay(java.time.ZoneId.systemDefault()).toInstant();
        Instant endOfDay = date.plusDays(1).atStartOfDay(java.time.ZoneId.systemDefault()).toInstant();
        return emergencyAlertRepository.countByCreatedAtBetween(startOfDay, endOfDay);
    }

    /**
     * Get critical emergency alert count.
     */
    @Transactional(readOnly = true)
    public long getCriticalEmergencyAlertCount() {
        return emergencyAlertRepository.countByUrgencyLevelAndResolvedAtIsNull(UrgencyLevel.CRITICAL);
    }

    /**
     * Get resolved emergency alert count for a specific date.
     */
    @Transactional(readOnly = true)
    public long getResolvedEmergencyAlertCountForDate(java.time.LocalDate date) {
        Instant startOfDay = date.atStartOfDay(java.time.ZoneId.systemDefault()).toInstant();
        Instant endOfDay = date.plusDays(1).atStartOfDay(java.time.ZoneId.systemDefault()).toInstant();
        return emergencyAlertRepository.countByResolvedAtBetween(startOfDay, endOfDay);
    }
}