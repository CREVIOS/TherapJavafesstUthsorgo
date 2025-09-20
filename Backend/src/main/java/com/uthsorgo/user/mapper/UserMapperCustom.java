package com.uthsorgo.user.mapper;

import com.uthsorgo.user.User;
import com.uthsorgo.user.ProviderUser;
import com.uthsorgo.user.PatientUser;
import com.uthsorgo.user.AdminUser;
import com.uthsorgo.user.dto.UserResponse;
import org.springframework.stereotype.Component;

import java.util.List;

/**
 * Custom mapper implementation to handle specialized user fields.
 * This class provides the actual implementation for mapping specialized user types
 * that require custom logic beyond what MapStruct can handle automatically.
 * 
 * @author Uthsorgo Team
 */
@Component
public class UserMapperCustom {

    /**
     * Convert User entity to UserResponse DTO with specialized user fields.
     * This method handles the base User fields and maps specialized fields
     * based on the user type (Provider, Patient, Admin).
     */
    public UserResponse toResponseWithSpecializedFields(User user) {
        if (user == null) {
            return null;
        }

        UserResponse.UserResponseBuilder response = UserResponse.builder()
                .id(user.getId())
                .email(user.getEmail())
                .name(user.getName())
                .role(user.getRole())
                .phone(user.getPhone())
                .is_active(user.getIsActive())
                .created_at(user.getCreatedAt())
                .push_notifications_enabled(user.getPushNotificationsEnabled())
                .email_notifications_enabled(user.getEmailNotificationsEnabled());

        // Map specialized user fields based on user type
        if (user instanceof ProviderUser) {
            ProviderUser provider = (ProviderUser) user;
            response.specialization(provider.getSpecialization())
                    .licenseNumber(provider.getLicenseNumber())
                    .location(provider.getLocation())
                    .experience_years(provider.getExperienceYears())
                    .is_verified(provider.getIsVerified())
                    .bio(provider.getBio());
        } else if (user instanceof PatientUser) {
            PatientUser patient = (PatientUser) user;
            response.date_of_birth(patient.getDateOfBirth())
                    .gender(patient.getGender())
                    .blood_type(patient.getBloodType())
                    .allergies(patient.getAllergies())
                    .emergency_contact(patient.getEmergencyContact())
                    .medical_history(patient.getMedicalHistory())
                    .height(patient.getHeight())
                    .weight(patient.getWeight())
                    .occupation(patient.getOccupation())
                    .marital_status(patient.getMaritalStatus())
                    .address(patient.getAddress());
        } else if (user instanceof AdminUser) {
            AdminUser admin = (AdminUser) user;
            response.access_level(admin.getAccessLevel())
                    .department(admin.getDepartment())
                    .permissions(admin.getPermissions() != null ? admin.getPermissions().toString() : null);
        }

        return response.build();
    }

    /**
     * Convert list of User entities to list of UserResponse DTOs with specialized fields.
     */
    public List<UserResponse> toResponseListWithSpecializedFields(List<User> users) {
        if (users == null) {
            return null;
        }
        return users.stream()
                .map(this::toResponseWithSpecializedFields)
                .toList();
    }
}
