package com.uthsorgo.service;

import com.uthsorgo.entity.EmergencyAlert;
import com.uthsorgo.entity.Notification;
import com.uthsorgo.repository.NotificationRepository;
import com.uthsorgo.repository.NotificationsDeliveryLogRepository;
import com.uthsorgo.entity.NotificationsDeliveryLog;
import com.uthsorgo.user.User;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Transactional
public class NotificationService {

    private final NotificationRepository notificationRepository;
    private final NotificationsDeliveryLogRepository deliveryLogRepository;

    public Notification createNotification(Notification notification) {
        return notificationRepository.save(notification);
    }

    public Optional<Notification> findById(UUID id) {
        return notificationRepository.findById(id);
    }

    public List<Notification> getUnreadNotifications(User user) {
        return notificationRepository.findByUserAndIsReadFalseOrderByCreatedAtDesc(user);
    }

    public List<Notification> getUnreadNotifications(UUID userId) {
        return notificationRepository.findByUserIdAndIsReadFalseOrderByCreatedAtDesc(userId);
    }

    public Long getUnreadNotificationCount(UUID userId) {
        return notificationRepository.countUnreadByUserId(userId);
    }

    public List<Notification> getHighPriorityNotifications(User user) {
        return notificationRepository.findByUserAndMinPriority(user, 3);
    }

    public List<Notification> getRecentNotifications(UUID userId, int hours) {
        Instant since = Instant.now().minus(hours, ChronoUnit.HOURS);
        return notificationRepository.findRecentNotifications(userId, since);
    }

    public void markAsRead(UUID notificationId) {
        Optional<Notification> notification = notificationRepository.findById(notificationId);
        notification.ifPresent(n -> {
            n.markAsRead();
            notificationRepository.save(n);
        });
    }

    public void markAllAsRead(UUID userId) {
        List<Notification> unreadNotifications = notificationRepository
                .findByUserIdAndIsReadFalseOrderByCreatedAtDesc(userId);

        unreadNotifications.forEach(n -> {
            n.markAsRead();
            notificationRepository.save(n);
        });
    }

    public Notification sendNotification(User user, String title, String message, String type) {
        return sendNotification(user, title, message, type, 1, null);
    }

    public Notification sendNotification(User user, String title, String message, String type,
            Integer priority, Map<String, Object> metadata) {
        Notification notification = Notification.builder()
                .user(user)
                .title(title)
                .message(message)
                .type(type)
                .priority(priority)
                .metadata(metadata)
                .channel("app")
                .build();

        Notification saved = createNotification(notification);
        // Quick log entry - actual push/email sending would update these fields
        NotificationsDeliveryLog log = NotificationsDeliveryLog.builder()
                .user(user)
                .notification(saved)
                .type(type)
                .title(title)
                .message(message)
                .deliveryMethod("push")
                .deliveryStatus("pending")
                .referenceId(notification.getReferenceId())
                .referenceType(notification.getReferenceType())
                .build();
        deliveryLogRepository.save(log);
        return saved;
    }

    public Notification sendCriticalEmergencyNotification(EmergencyAlert alert) {
        Map<String, Object> metadata = new HashMap<>();
        metadata.put("alertId", alert.getId());
        metadata.put("urgencyLevel", alert.getUrgencyLevel());
        metadata.put("alertType", alert.getAlertType());

        return sendNotification(
                alert.getPatient(),
                "CRITICAL EMERGENCY ALERT",
                alert.getMessage(),
                "EMERGENCY_CRITICAL",
                5,
                metadata);
    }

    public Notification sendHighPriorityNotification(EmergencyAlert alert) {
        Map<String, Object> metadata = new HashMap<>();
        metadata.put("alertId", alert.getId());
        metadata.put("urgencyLevel", alert.getUrgencyLevel());
        metadata.put("alertType", alert.getAlertType());

        return sendNotification(
                alert.getPatient(),
                "High Priority Alert",
                alert.getMessage(),
                "EMERGENCY_HIGH",
                4,
                metadata);
    }

    public void sendAlertResolvedNotification(EmergencyAlert alert, String resolvedBy) {
        Map<String, Object> metadata = new HashMap<>();
        metadata.put("alertId", alert.getId());
        metadata.put("resolvedBy", resolvedBy);

        sendNotification(
                alert.getPatient(),
                "Emergency Alert Resolved",
                "Your emergency alert has been resolved by " + resolvedBy,
                "ALERT_RESOLVED",
                2,
                metadata);
    }

    public void sendAppointmentReminder(User user, UUID appointmentId, String providerName, Instant appointmentTime) {
        Map<String, Object> metadata = new HashMap<>();
        metadata.put("appointmentId", appointmentId);
        metadata.put("appointmentTime", appointmentTime);

        sendNotification(
                user,
                "Appointment Reminder",
                "You have an appointment with " + providerName + " coming up",
                "APPOINTMENT_REMINDER",
                3,
                metadata);
    }

    public void sendMedicationReminder(User user, String medicationName) {
        sendNotification(
                user,
                "Medication Reminder",
                "Time to take your " + medicationName,
                "MEDICATION_REMINDER",
                2,
                null);
    }

    public void deleteNotification(UUID notificationId) {
        notificationRepository.deleteById(notificationId);
    }

    @Transactional(readOnly = true)
    public List<Notification> getNotificationsByReference(UUID referenceId, String referenceType) {
        return notificationRepository.findByReferenceIdAndReferenceType(referenceId, referenceType);
    }

    /**
     * Get notification count for a specific date.
     */
    @Transactional(readOnly = true)
    public long getNotificationCountForDate(java.time.LocalDate date) {
        Instant startOfDay = date.atStartOfDay(java.time.ZoneId.systemDefault()).toInstant();
        Instant endOfDay = date.plusDays(1).atStartOfDay(java.time.ZoneId.systemDefault()).toInstant();
        return notificationRepository.countByCreatedAtBetween(startOfDay, endOfDay);
    }
}