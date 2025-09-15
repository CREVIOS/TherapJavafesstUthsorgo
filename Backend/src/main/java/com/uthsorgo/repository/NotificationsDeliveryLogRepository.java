package com.uthsorgo.repository;

import com.uthsorgo.entity.NotificationsDeliveryLog;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.UUID;

public interface NotificationsDeliveryLogRepository extends JpaRepository<NotificationsDeliveryLog, UUID> {
}
