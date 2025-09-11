package com.uthsorgo.repository;

import com.uthsorgo.entity.ProviderWeeklySchedule;
import com.uthsorgo.user.ProviderUser;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.DayOfWeek;
import java.util.List;
import java.util.UUID;

@Repository
public interface ProviderWeeklyScheduleRepository extends JpaRepository<ProviderWeeklySchedule, UUID> {
    
    List<ProviderWeeklySchedule> findByProviderAndIsActiveTrue(ProviderUser provider);
    
    List<ProviderWeeklySchedule> findByProviderIdAndIsActiveTrue(UUID providerId);
    
    List<ProviderWeeklySchedule> findByProviderAndDayOfWeekAndIsActiveTrue(ProviderUser provider, DayOfWeek dayOfWeek);
}