package com.uthsorgo.repository;

import com.uthsorgo.entity.ProviderUnavailable;
import com.uthsorgo.user.ProviderUser;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.UUID;

@Repository
public interface ProviderUnavailableRepository extends JpaRepository<ProviderUnavailable, UUID> {

       List<ProviderUnavailable> findByProvider(ProviderUser provider);

       @Query("SELECT u FROM ProviderUnavailable u JOIN FETCH u.provider WHERE u.provider = :provider ORDER BY u.unavailableDate DESC")
       List<ProviderUnavailable> findByProviderOrderByUnavailableDateDesc(ProviderUser provider);

       @Query("SELECT u FROM ProviderUnavailable u WHERE u.provider = :provider " +
                     "AND u.unavailableDate = :date " +
                     "AND ((u.startTime IS NULL AND u.endTime IS NULL) OR (u.endTime > :startTime AND u.startTime < :endTime))")
       List<ProviderUnavailable> findProviderUnavailabilityDuring(@Param("provider") ProviderUser provider,
                     @Param("date") LocalDate date,
                     @Param("startTime") LocalTime startTime,
                     @Param("endTime") LocalTime endTime);
}