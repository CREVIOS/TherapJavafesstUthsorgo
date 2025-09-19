package com.uthsorgo.repository;

import com.uthsorgo.entity.Notification;
import com.uthsorgo.user.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

@Repository
public interface NotificationRepository extends JpaRepository<Notification, UUID> {
    
    List<Notification> findByUserAndIsReadFalseOrderByCreatedAtDesc(User user);
    
    List<Notification> findByUserIdAndIsReadFalseOrderByCreatedAtDesc(UUID userId);
    
    @Query("SELECT COUNT(n) FROM Notification n WHERE n.user.id = :userId AND n.isRead = false")
    Long countUnreadByUserId(@Param("userId") UUID userId);
    
    List<Notification> findByUserAndTypeAndIsReadFalse(User user, String type);
    
    @Query("SELECT n FROM Notification n WHERE n.user = :user " +
           "AND n.priority >= :minPriority " +
           "ORDER BY n.priority DESC, n.createdAt DESC")
    List<Notification> findByUserAndMinPriority(@Param("user") User user, 
                                               @Param("minPriority") Integer minPriority);
    
    @Query("SELECT n FROM Notification n WHERE n.user.id = :userId " +
           "AND n.createdAt >= :since " +
           "ORDER BY n.createdAt DESC")
    List<Notification> findRecentNotifications(@Param("userId") UUID userId, 
                                              @Param("since") Instant since);
    
    List<Notification> findByReferenceIdAndReferenceType(UUID referenceId, String referenceType);

    /**
     * Count notifications created between dates.
     */
    long countByCreatedAtBetween(Instant startDate, Instant endDate);

    /**
     * Count unread notifications.
     */
    long countByIsReadFalse();
}