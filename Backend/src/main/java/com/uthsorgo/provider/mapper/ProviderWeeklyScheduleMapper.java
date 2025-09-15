package com.uthsorgo.provider.mapper;

import com.uthsorgo.entity.ProviderWeeklySchedule;
import com.uthsorgo.provider.dto.ProviderWeeklyScheduleResponse;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.ReportingPolicy;

import java.util.List;

/**
 * MapStruct mapper for converting between ProviderWeeklySchedule entity and DTOs.
 */
@Mapper(componentModel = "spring", unmappedTargetPolicy = ReportingPolicy.IGNORE, implementationName = "Generated<CLASS_NAME>Impl")
public interface ProviderWeeklyScheduleMapper {

    /**
     * Convert ProviderWeeklySchedule entity to ProviderWeeklyScheduleResponse DTO.
     * Only maps the provider ID to avoid overfetching.
     */
    @Mapping(target = "providerId", source = "provider.id")
    @Mapping(target = "dayOfWeekAsJava", source = "dayOfWeekAsJava")
    ProviderWeeklyScheduleResponse toResponse(ProviderWeeklySchedule schedule);

    /**
     * Convert list of ProviderWeeklySchedule entities to list of ProviderWeeklyScheduleResponse DTOs.
     */
    List<ProviderWeeklyScheduleResponse> toResponseList(List<ProviderWeeklySchedule> schedules);
}
