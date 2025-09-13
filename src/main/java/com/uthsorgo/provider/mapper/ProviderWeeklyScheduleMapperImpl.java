package com.uthsorgo.provider.mapper;

import com.uthsorgo.entity.ProviderWeeklySchedule;
import com.uthsorgo.provider.dto.ProviderWeeklyScheduleResponse;
import com.uthsorgo.user.ProviderUser;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

import org.springframework.context.annotation.Primary;
import org.springframework.stereotype.Component;

/**
 * Custom implementation of ProviderWeeklyScheduleMapper that ensures
 * no timezone conversion happens for LocalTime fields.
 * 
 * This implementation takes precedence over the MapStruct generated one via @Primary annotation.
 */
@Component
@Primary
public class ProviderWeeklyScheduleMapperImpl implements ProviderWeeklyScheduleMapper {

    @Override
    public ProviderWeeklyScheduleResponse toResponse(ProviderWeeklySchedule schedule) {
        if (schedule == null) {
            return null;
        }

        ProviderWeeklyScheduleResponse.ProviderWeeklyScheduleResponseBuilder providerWeeklyScheduleResponse = ProviderWeeklyScheduleResponse.builder();

        providerWeeklyScheduleResponse.providerId(scheduleProviderId(schedule));
        providerWeeklyScheduleResponse.dayOfWeekAsJava(schedule.getDayOfWeekAsJava());
        providerWeeklyScheduleResponse.id(schedule.getId());
        providerWeeklyScheduleResponse.dayOfWeek(schedule.getDayOfWeek());
        
        // Direct copy of LocalTime without any conversions to preserve DB values
        providerWeeklyScheduleResponse.startTime(schedule.getStartTime());
        providerWeeklyScheduleResponse.endTime(schedule.getEndTime());
        
        providerWeeklyScheduleResponse.slotDurationMinutes(schedule.getSlotDurationMinutes());
        providerWeeklyScheduleResponse.isActive(schedule.getIsActive());

        return providerWeeklyScheduleResponse.build();
    }

    @Override
    public List<ProviderWeeklyScheduleResponse> toResponseList(List<ProviderWeeklySchedule> schedules) {
        if (schedules == null) {
            return null;
        }

        List<ProviderWeeklyScheduleResponse> list = new ArrayList<>(schedules.size());
        for (ProviderWeeklySchedule providerWeeklySchedule : schedules) {
            list.add(toResponse(providerWeeklySchedule));
        }

        return list;
    }

    private UUID scheduleProviderId(ProviderWeeklySchedule providerWeeklySchedule) {
        ProviderUser provider = providerWeeklySchedule.getProvider();
        if (provider == null) {
            return null;
        }
        return provider.getId();
    }
}
