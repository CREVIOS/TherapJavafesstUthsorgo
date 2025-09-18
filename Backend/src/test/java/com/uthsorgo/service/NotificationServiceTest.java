package com.uthsorgo.service;

import com.uthsorgo.entity.EmergencyAlert;
import com.uthsorgo.entity.Notification;
import com.uthsorgo.entity.NotificationsDeliveryLog;
import com.uthsorgo.entity.enums.UrgencyLevel;
import com.uthsorgo.repository.NotificationRepository;
import com.uthsorgo.repository.NotificationsDeliveryLogRepository;
import com.uthsorgo.user.PatientUser;
import com.uthsorgo.user.User;
import com.uthsorgo.user.enums.UserRole;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class NotificationServiceTest {

    @Mock
    private NotificationRepository notificationRepository;

    @Mock
    private NotificationsDeliveryLogRepository deliveryLogRepository;

    private NotificationService notificationService;

    private User testUser;
    private Notification testNotification;
    private EmergencyAlert testEmergencyAlert;

    @BeforeEach
    void setUp() {
        notificationService = new NotificationService(notificationRepository, deliveryLogRepository);

        testUser = PatientUser.builder()
                .id(UUID.randomUUID())
                .email("user@test.com")
                .name("Test User")
                .role(UserRole.PATIENT)
                .build();

        testNotification = Notification.builder()
                .id(UUID.randomUUID())
                .user(testUser)
                .title("Test Notification")
                .message("Test message")
                .type("TEST")
                .priority(1)
                .isRead(false)
                .channel("app")
                .createdAt(Instant.now())
                .build();

        testEmergencyAlert = EmergencyAlert.builder()
                .id(UUID.randomUUID())
                .patient((PatientUser) testUser)
                .alertType("HEALTH_CRITICAL")
                .urgencyLevel(UrgencyLevel.CRITICAL)
                .message("Critical health alert")
                .createdAt(Instant.now())
                .build();
    }

    @Test
    void createNotification_shouldSaveAndReturnNotification() {
        when(notificationRepository.save(testNotification)).thenReturn(testNotification);

        Notification result = notificationService.createNotification(testNotification);

        assertThat(result).isEqualTo(testNotification);
        verify(notificationRepository).save(testNotification);
    }

    @Test
    void findById_withValidId_shouldReturnNotification() {
        UUID notificationId = UUID.randomUUID();
        when(notificationRepository.findById(notificationId)).thenReturn(Optional.of(testNotification));

        Optional<Notification> result = notificationService.findById(notificationId);

        assertThat(result).isPresent().contains(testNotification);
        verify(notificationRepository).findById(notificationId);
    }

    @Test
    void findById_withInvalidId_shouldReturnEmpty() {
        UUID notificationId = UUID.randomUUID();
        when(notificationRepository.findById(notificationId)).thenReturn(Optional.empty());

        Optional<Notification> result = notificationService.findById(notificationId);

        assertThat(result).isEmpty();
        verify(notificationRepository).findById(notificationId);
    }

    @Test
    void getUnreadNotifications_withUser_shouldReturnUnreadNotifications() {
        List<Notification> unreadNotifications = List.of(testNotification);
        when(notificationRepository.findByUserAndIsReadFalseOrderByCreatedAtDesc(testUser))
                .thenReturn(unreadNotifications);

        List<Notification> result = notificationService.getUnreadNotifications(testUser);

        assertThat(result).isEqualTo(unreadNotifications);
        verify(notificationRepository).findByUserAndIsReadFalseOrderByCreatedAtDesc(testUser);
    }

    @Test
    void getUnreadNotifications_withUserId_shouldReturnUnreadNotifications() {
        UUID userId = UUID.randomUUID();
        List<Notification> unreadNotifications = List.of(testNotification);
        when(notificationRepository.findByUserIdAndIsReadFalseOrderByCreatedAtDesc(userId))
                .thenReturn(unreadNotifications);

        List<Notification> result = notificationService.getUnreadNotifications(userId);

        assertThat(result).isEqualTo(unreadNotifications);
        verify(notificationRepository).findByUserIdAndIsReadFalseOrderByCreatedAtDesc(userId);
    }

    @Test
    void getUnreadNotificationCount_shouldReturnCount() {
        UUID userId = UUID.randomUUID();
        Long expectedCount = 5L;
        when(notificationRepository.countUnreadByUserId(userId)).thenReturn(expectedCount);

        Long result = notificationService.getUnreadNotificationCount(userId);

        assertThat(result).isEqualTo(expectedCount);
        verify(notificationRepository).countUnreadByUserId(userId);
    }

    @Test
    void getHighPriorityNotifications_shouldReturnHighPriorityNotifications() {
        List<Notification> highPriorityNotifications = List.of(testNotification);
        when(notificationRepository.findByUserAndMinPriority(testUser, 3))
                .thenReturn(highPriorityNotifications);

        List<Notification> result = notificationService.getHighPriorityNotifications(testUser);

        assertThat(result).isEqualTo(highPriorityNotifications);
        verify(notificationRepository).findByUserAndMinPriority(testUser, 3);
    }

    @Test
    void getRecentNotifications_shouldReturnRecentNotifications() {
        UUID userId = UUID.randomUUID();
        int hours = 24;
        Instant expectedSince = Instant.now().minus(hours, ChronoUnit.HOURS);
        List<Notification> recentNotifications = List.of(testNotification);
        when(notificationRepository.findRecentNotifications(eq(userId), any(Instant.class)))
                .thenReturn(recentNotifications);

        List<Notification> result = notificationService.getRecentNotifications(userId, hours);

        assertThat(result).isEqualTo(recentNotifications);
        verify(notificationRepository).findRecentNotifications(eq(userId), any(Instant.class));
    }

    @Test
    void markAsRead_whenNotificationExists_shouldMarkAsReadAndSave() {
        UUID notificationId = UUID.randomUUID();
        Notification notification = spy(testNotification);
        when(notificationRepository.findById(notificationId)).thenReturn(Optional.of(notification));
        when(notificationRepository.save(any(Notification.class))).thenReturn(notification);

        notificationService.markAsRead(notificationId);

        verify(notification).markAsRead();
        verify(notificationRepository).save(notification);
    }

    @Test
    void markAsRead_whenNotificationDoesNotExist_shouldDoNothing() {
        UUID notificationId = UUID.randomUUID();
        when(notificationRepository.findById(notificationId)).thenReturn(Optional.empty());

        notificationService.markAsRead(notificationId);

        verify(notificationRepository, never()).save(any());
    }

    @Test
    void markAllAsRead_shouldMarkAllUnreadNotificationsAsRead() {
        UUID userId = UUID.randomUUID();
        Notification notification1 = spy(testNotification);
        Notification notification2 = spy(testNotification);
        List<Notification> unreadNotifications = List.of(notification1, notification2);

        when(notificationRepository.findByUserIdAndIsReadFalseOrderByCreatedAtDesc(userId))
                .thenReturn(unreadNotifications);
        when(notificationRepository.save(any(Notification.class)))
                .thenReturn(notification1, notification2);

        notificationService.markAllAsRead(userId);

        verify(notification1).markAsRead();
        verify(notification2).markAsRead();
        verify(notificationRepository, times(2)).save(any(Notification.class));
    }

    @Test
    void sendNotification_withBasicParameters_shouldCreateNotificationAndDeliveryLog() {
        when(notificationRepository.save(any(Notification.class))).thenReturn(testNotification);
        when(deliveryLogRepository.save(any(NotificationsDeliveryLog.class)))
                .thenReturn(new NotificationsDeliveryLog());

        Notification result = notificationService.sendNotification(
                testUser, "Test Title", "Test Message", "TEST");

        assertThat(result).isEqualTo(testNotification);

        ArgumentCaptor<Notification> notificationCaptor = ArgumentCaptor.forClass(Notification.class);
        verify(notificationRepository).save(notificationCaptor.capture());

        Notification capturedNotification = notificationCaptor.getValue();
        assertThat(capturedNotification.getUser()).isEqualTo(testUser);
        assertThat(capturedNotification.getTitle()).isEqualTo("Test Title");
        assertThat(capturedNotification.getMessage()).isEqualTo("Test Message");
        assertThat(capturedNotification.getType()).isEqualTo("TEST");
        assertThat(capturedNotification.getPriority()).isEqualTo(1);
        assertThat(capturedNotification.getChannel()).isEqualTo("app");

        verify(deliveryLogRepository).save(any(NotificationsDeliveryLog.class));
    }

    @Test
    void sendNotification_withAllParameters_shouldCreateNotificationWithMetadata() {
        Map<String, Object> metadata = new HashMap<>();
        metadata.put("key", "value");

        when(notificationRepository.save(any(Notification.class))).thenReturn(testNotification);
        when(deliveryLogRepository.save(any(NotificationsDeliveryLog.class)))
                .thenReturn(new NotificationsDeliveryLog());

        Notification result = notificationService.sendNotification(
                testUser, "Test Title", "Test Message", "TEST", 3, metadata);

        assertThat(result).isEqualTo(testNotification);

        ArgumentCaptor<Notification> notificationCaptor = ArgumentCaptor.forClass(Notification.class);
        verify(notificationRepository).save(notificationCaptor.capture());

        Notification capturedNotification = notificationCaptor.getValue();
        assertThat(capturedNotification.getPriority()).isEqualTo(3);
        assertThat(capturedNotification.getMetadata()).isEqualTo(metadata);
    }

    @Test
    void sendCriticalEmergencyNotification_shouldCreateCriticalNotificationWithMetadata() {
        when(notificationRepository.save(any(Notification.class))).thenReturn(testNotification);
        when(deliveryLogRepository.save(any(NotificationsDeliveryLog.class)))
                .thenReturn(new NotificationsDeliveryLog());

        Notification result = notificationService.sendCriticalEmergencyNotification(testEmergencyAlert);

        assertThat(result).isEqualTo(testNotification);

        ArgumentCaptor<Notification> notificationCaptor = ArgumentCaptor.forClass(Notification.class);
        verify(notificationRepository).save(notificationCaptor.capture());

        Notification capturedNotification = notificationCaptor.getValue();
        assertThat(capturedNotification.getTitle()).isEqualTo("CRITICAL EMERGENCY ALERT");
        assertThat(capturedNotification.getType()).isEqualTo("EMERGENCY_CRITICAL");
        assertThat(capturedNotification.getPriority()).isEqualTo(5);
        assertThat(capturedNotification.getMetadata()).containsKey("alertId");
        assertThat(capturedNotification.getMetadata()).containsKey("urgencyLevel");
        assertThat(capturedNotification.getMetadata()).containsKey("alertType");
    }

    @Test
    void sendHighPriorityNotification_shouldCreateHighPriorityNotificationWithMetadata() {
        when(notificationRepository.save(any(Notification.class))).thenReturn(testNotification);
        when(deliveryLogRepository.save(any(NotificationsDeliveryLog.class)))
                .thenReturn(new NotificationsDeliveryLog());

        Notification result = notificationService.sendHighPriorityNotification(testEmergencyAlert);

        assertThat(result).isEqualTo(testNotification);

        ArgumentCaptor<Notification> notificationCaptor = ArgumentCaptor.forClass(Notification.class);
        verify(notificationRepository).save(notificationCaptor.capture());

        Notification capturedNotification = notificationCaptor.getValue();
        assertThat(capturedNotification.getTitle()).isEqualTo("High Priority Alert");
        assertThat(capturedNotification.getType()).isEqualTo("EMERGENCY_HIGH");
        assertThat(capturedNotification.getPriority()).isEqualTo(4);
    }

    @Test
    void sendAlertResolvedNotification_shouldCreateResolvedNotificationWithResolverInfo() {
        String resolvedBy = "Dr. Smith";
        when(notificationRepository.save(any(Notification.class))).thenReturn(testNotification);
        when(deliveryLogRepository.save(any(NotificationsDeliveryLog.class)))
                .thenReturn(new NotificationsDeliveryLog());

        notificationService.sendAlertResolvedNotification(testEmergencyAlert, resolvedBy);

        ArgumentCaptor<Notification> notificationCaptor = ArgumentCaptor.forClass(Notification.class);
        verify(notificationRepository).save(notificationCaptor.capture());

        Notification capturedNotification = notificationCaptor.getValue();
        assertThat(capturedNotification.getTitle()).isEqualTo("Emergency Alert Resolved");
        assertThat(capturedNotification.getMessage()).contains(resolvedBy);
        assertThat(capturedNotification.getType()).isEqualTo("ALERT_RESOLVED");
        assertThat(capturedNotification.getPriority()).isEqualTo(2);
        assertThat(capturedNotification.getMetadata()).containsKey("resolvedBy");
    }

    @Test
    void sendAppointmentReminder_shouldCreateAppointmentReminderNotification() {
        UUID appointmentId = UUID.randomUUID();
        String providerName = "Dr. Test";
        Instant appointmentTime = Instant.now().plus(1, ChronoUnit.HOURS);

        when(notificationRepository.save(any(Notification.class))).thenReturn(testNotification);
        when(deliveryLogRepository.save(any(NotificationsDeliveryLog.class)))
                .thenReturn(new NotificationsDeliveryLog());

        notificationService.sendAppointmentReminder(testUser, appointmentId, providerName, appointmentTime);

        ArgumentCaptor<Notification> notificationCaptor = ArgumentCaptor.forClass(Notification.class);
        verify(notificationRepository).save(notificationCaptor.capture());

        Notification capturedNotification = notificationCaptor.getValue();
        assertThat(capturedNotification.getTitle()).isEqualTo("Appointment Reminder");
        assertThat(capturedNotification.getMessage()).contains(providerName);
        assertThat(capturedNotification.getType()).isEqualTo("APPOINTMENT_REMINDER");
        assertThat(capturedNotification.getPriority()).isEqualTo(3);
        assertThat(capturedNotification.getMetadata()).containsKey("appointmentId");
        assertThat(capturedNotification.getMetadata()).containsKey("appointmentTime");
    }

    @Test
    void sendMedicationReminder_shouldCreateMedicationReminderNotification() {
        String medicationName = "Aspirin";
        when(notificationRepository.save(any(Notification.class))).thenReturn(testNotification);
        when(deliveryLogRepository.save(any(NotificationsDeliveryLog.class)))
                .thenReturn(new NotificationsDeliveryLog());

        notificationService.sendMedicationReminder(testUser, medicationName);

        ArgumentCaptor<Notification> notificationCaptor = ArgumentCaptor.forClass(Notification.class);
        verify(notificationRepository).save(notificationCaptor.capture());

        Notification capturedNotification = notificationCaptor.getValue();
        assertThat(capturedNotification.getTitle()).isEqualTo("Medication Reminder");
        assertThat(capturedNotification.getMessage()).contains(medicationName);
        assertThat(capturedNotification.getType()).isEqualTo("MEDICATION_REMINDER");
        assertThat(capturedNotification.getPriority()).isEqualTo(2);
    }

    @Test
    void deleteNotification_shouldCallRepositoryDeleteById() {
        UUID notificationId = UUID.randomUUID();

        notificationService.deleteNotification(notificationId);

        verify(notificationRepository).deleteById(notificationId);
    }

    @Test
    void getNotificationsByReference_shouldReturnNotificationsByReference() {
        UUID referenceId = UUID.randomUUID();
        String referenceType = "APPOINTMENT";
        List<Notification> notifications = List.of(testNotification);

        when(notificationRepository.findByReferenceIdAndReferenceType(referenceId, referenceType))
                .thenReturn(notifications);

        List<Notification> result = notificationService.getNotificationsByReference(referenceId, referenceType);

        assertThat(result).isEqualTo(notifications);
        verify(notificationRepository).findByReferenceIdAndReferenceType(referenceId, referenceType);
    }
}