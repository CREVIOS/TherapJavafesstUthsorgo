package com.uthsorgo.repository;

import com.uthsorgo.entity.ProviderWeeklySchedule;
import com.uthsorgo.user.ProviderUser;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface ProviderWeeklyScheduleRepository extends JpaRepository<ProviderWeeklySchedule, UUID> {

    @Query("SELECT s FROM ProviderWeeklySchedule s JOIN FETCH s.provider WHERE s.provider = :provider AND s.isActive = true")
    List<ProviderWeeklySchedule> findByProviderAndIsActiveTrue(ProviderUser provider);

    List<ProviderWeeklySchedule> findByProviderIdAndIsActiveTrue(UUID providerId);

    List<ProviderWeeklySchedule> findByProviderAndDayOfWeekAndIsActiveTrue(ProviderUser provider, Integer dayOfWeek);
    
    @Modifying
    @Query("DELETE FROM ProviderWeeklySchedule s WHERE s.provider.id = :providerId")
    void deleteAllByProviderId(UUID providerId);
}