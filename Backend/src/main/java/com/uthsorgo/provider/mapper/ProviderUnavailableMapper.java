package com.uthsorgo.provider.mapper;

import com.uthsorgo.entity.ProviderUnavailable;
import com.uthsorgo.provider.dto.ProviderUnavailableResponse;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.ReportingPolicy;

import java.util.List;

/**
 * MapStruct mapper for converting between ProviderUnavailable entity and DTOs.
 */
@Mapper(componentModel = "spring", unmappedTargetPolicy = ReportingPolicy.IGNORE)
public interface ProviderUnavailableMapper {

    /**
     * Convert ProviderUnavailable entity to ProviderUnavailableResponse DTO.
     * Only maps the provider ID to avoid overfetching.
     */
    @Mapping(target = "providerId", source = "provider.id")
    ProviderUnavailableResponse toResponse(ProviderUnavailable unavailable);

    /**
     * Convert list of ProviderUnavailable entities to list of ProviderUnavailableResponse DTOs.
     */
    List<ProviderUnavailableResponse> toResponseList(List<ProviderUnavailable> unavailabilities);
}
