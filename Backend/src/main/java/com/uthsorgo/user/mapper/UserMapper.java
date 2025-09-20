package com.uthsorgo.user.mapper;

import com.uthsorgo.user.User;
import com.uthsorgo.user.ProviderUser;
import com.uthsorgo.user.PatientUser;
import com.uthsorgo.user.AdminUser;
import com.uthsorgo.user.dto.UserCreateRequest;
import com.uthsorgo.user.dto.UserResponse;
import com.uthsorgo.user.dto.UserUpdateRequest;
import org.mapstruct.*;
import org.springframework.stereotype.Component;

import java.util.List;

/**
 * MapStruct mapper for converting between User entity and DTOs.
 * 
 * This mapper handles the conversion between User entities and their
 * corresponding Data Transfer Objects (DTOs) for API requests and responses.
 * Includes support for specialized user types (Provider, Patient, Admin).
 * 
 * @author Uthsorgo Team
 */
@Mapper(componentModel = "spring", unmappedTargetPolicy = ReportingPolicy.IGNORE, nullValuePropertyMappingStrategy = NullValuePropertyMappingStrategy.IGNORE)
public interface UserMapper {

    /**
     * Convert User entity to UserResponse DTO.
     * This method handles the base User fields and delegates to specialized methods
     * for user-specific fields.
     */
    @Mapping(target = "specialization", ignore = true)
    @Mapping(target = "licenseNumber", ignore = true)
    @Mapping(target = "location", ignore = true)
    @Mapping(target = "experience_years", ignore = true)
    @Mapping(target = "is_verified", ignore = true)
    @Mapping(target = "bio", ignore = true)
    @Mapping(target = "date_of_birth", ignore = true)
    @Mapping(target = "gender", ignore = true)
    @Mapping(target = "blood_type", ignore = true)
    @Mapping(target = "allergies", ignore = true)
    @Mapping(target = "emergency_contact", ignore = true)
    @Mapping(target = "medical_history", ignore = true)
    @Mapping(target = "height", ignore = true)
    @Mapping(target = "weight", ignore = true)
    @Mapping(target = "occupation", ignore = true)
    @Mapping(target = "marital_status", ignore = true)
    @Mapping(target = "address", ignore = true)
    @Mapping(target = "access_level", ignore = true)
    @Mapping(target = "department", ignore = true)
    @Mapping(target = "permissions", ignore = true)
    @Mapping(target = "profile_url", ignore = true)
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
    @Mapping(target = "isActive", constant = "true")
    User toEntity(UserCreateRequest request);

    /**
     * Update User entity from UserUpdateRequest DTO.
     * Only non-null values from the request will update the entity.
     */
    @Mapping(target = "id", ignore = true)
    @Mapping(target = "role", ignore = true)
    @Mapping(target = "createdAt", ignore = true)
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

