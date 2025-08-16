package com.uthsorgo.user.mapper;

import com.uthsorgo.user.User;
import com.uthsorgo.user.dto.UserCreateRequest;
import com.uthsorgo.user.dto.UserResponse;
import com.uthsorgo.user.dto.UserUpdateRequest;
import org.mapstruct.*;

import java.util.List;

/**
 * MapStruct mapper for converting between User entity and DTOs.
 * 
 * This mapper handles the conversion between User entities and their
 * corresponding Data Transfer Objects (DTOs) for API requests and responses.
 * 
 * @author Uthsorgo Team
 */
@Mapper(componentModel = "spring", unmappedTargetPolicy = ReportingPolicy.IGNORE, nullValuePropertyMappingStrategy = NullValuePropertyMappingStrategy.IGNORE)
public interface UserMapper {

    /**
     * Convert User entity to UserResponse DTO.
     */
    UserResponse toResponse(User user);

    /**
     * Convert list of User entities to list of UserResponse DTOs.
     */
    List<UserResponse> toResponseList(List<User> users);

    /**
     * Convert UserCreateRequest DTO to User entity.
     */
    @Mapping(target = "id", ignore = true)
    @Mapping(target = "createdAt", ignore = true)
    @Mapping(target = "updatedAt", ignore = true)
    @Mapping(target = "isActive", constant = "true")
    User toEntity(UserCreateRequest request);

    /**
     * Update User entity from UserUpdateRequest DTO.
     * Only non-null values from the request will update the entity.
     */
    @Mapping(target = "id", ignore = true)
    @Mapping(target = "role", ignore = true)
    @Mapping(target = "createdAt", ignore = true)
    @Mapping(target = "updatedAt", ignore = true)
    void updateEntityFromRequest(UserUpdateRequest request, @MappingTarget User user);

    /**
     * Convert User entity to UserCreateRequest DTO.
     * Useful for testing or data migration scenarios.
     */
    UserCreateRequest toCreateRequest(User user);

    /**
     * Convert User entity to UserUpdateRequest DTO.
     * Useful for populating update forms.
     */
    UserUpdateRequest toUpdateRequest(User user);
}
