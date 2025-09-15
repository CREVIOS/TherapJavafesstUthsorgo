package com.uthsorgo.user.mapper;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.uthsorgo.user.PatientUser;
import com.uthsorgo.user.User;
import com.uthsorgo.user.dto.PatientProfileResponse;
import com.uthsorgo.user.dto.PatientProfileUpdateRequest;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Map;

/**
 * Mapper for converting between PatientUser entities and DTOs.
 * Handles complex JSON fields like emergency contact and medical history.
 */
@Component
@RequiredArgsConstructor
@Slf4j
public class PatientMapper {

    private final ObjectMapper objectMapper;

    /**
     * Convert a PatientUser entity to a PatientProfileResponse DTO.
     */
    public PatientProfileResponse toResponse(PatientUser patientUser) {
        if (patientUser == null) {
            return null;
        }

        // Parse emergency contact JSON
        PatientProfileResponse.EmergencyContact emergencyContact = null;
        if (patientUser.getEmergencyContact() != null && !patientUser.getEmergencyContact().trim().isEmpty()) {
            try {
                emergencyContact = objectMapper.readValue(
                    patientUser.getEmergencyContact(),
                    PatientProfileResponse.EmergencyContact.class
                );
                log.debug("Successfully parsed emergency contact: {}", emergencyContact);
            } catch (JsonProcessingException e) {
                log.error("Error parsing emergency contact JSON: {} - Raw data: {}", e.getMessage(), patientUser.getEmergencyContact());
                // Create a default emergency contact structure
                emergencyContact = new PatientProfileResponse.EmergencyContact("", "", "");
            }
        }

        // Parse medical history JSON
        PatientProfileResponse.MedicalHistory medicalHistory = null;
        if (patientUser.getMedicalHistory() != null && !patientUser.getMedicalHistory().trim().isEmpty()) {
            try {
                medicalHistory = objectMapper.readValue(
                    patientUser.getMedicalHistory(),
                    PatientProfileResponse.MedicalHistory.class
                );
                log.debug("Successfully parsed medical history: {}", medicalHistory);
            } catch (JsonProcessingException e) {
                log.error("Error parsing medical history JSON: {} - Raw data: {}", e.getMessage(), patientUser.getMedicalHistory());
                // Create a default medical history structure
                medicalHistory = new PatientProfileResponse.MedicalHistory(List.of(), List.of(), List.of());
            }
        }

        // Build the response
        return PatientProfileResponse.builder()
            // Base User fields
            .id(patientUser.getId())
            .email(patientUser.getEmail())
            .name(patientUser.getName())
            .role(patientUser.getRole())
            .phone(patientUser.getPhone())
            .isActive(patientUser.isActive())
            .createdAt(patientUser.getCreatedAt())
            // Patient-specific fields
            .dateOfBirth(patientUser.getDateOfBirth())
            .age(patientUser.getAge())
            .gender(patientUser.getGender())
            .bloodType(patientUser.getBloodType())
            .allergies(patientUser.getAllergies())
            // Additional patient fields from database
            .height(patientUser.getHeight())
            .weight(patientUser.getWeight())
            .occupation(patientUser.getOccupation())
            .maritalStatus(patientUser.getMaritalStatus())
            .address(patientUser.getAddress())
            // Complex JSON fields
            .emergencyContact(emergencyContact)
            .medicalHistory(medicalHistory)
            .build();
    }

    /**
     * Update a PatientUser entity from a PatientProfileUpdateRequest DTO.
     */
    public void updateEntityFromRequest(PatientProfileUpdateRequest request, PatientUser patientUser) {
        if (request == null || patientUser == null) {
            return;
        }

        log.debug("Updating patient entity from request - EmergencyContact: {}, MedicalHistory: {}, Allergies: {}", 
            request.getEmergencyContact(), request.getMedicalHistory(), request.getAllergies());

        // Update base User fields
        User baseUser = patientUser;
        if (request.getName() != null) {
            baseUser.setName(request.getName());
        }
        if (request.getPhone() != null) {
            baseUser.setPhone(request.getPhone());
        }

        // Update patient-specific fields
        if (request.getDateOfBirth() != null) {
            patientUser.setDateOfBirth(request.getDateOfBirth());
        }
        if (request.getGender() != null) {
            patientUser.setGender(request.getGender());
        }
        if (request.getBloodType() != null) {
            patientUser.setBloodType(request.getBloodType());
        }
        if (request.getAllergies() != null) {
            patientUser.setAllergies(request.getAllergies());
        }

        // Convert complex objects to JSON
        if (request.getEmergencyContact() != null) {
            try {
                String emergencyContactJson = objectMapper.writeValueAsString(request.getEmergencyContact());
                log.debug("Converting emergency contact to JSON: {} -> {}", request.getEmergencyContact(), emergencyContactJson);
                patientUser.setEmergencyContact(emergencyContactJson);
                log.debug("Set emergency contact on patient entity");
            } catch (JsonProcessingException e) {
                log.error("Error converting emergency contact to JSON: {}", e.getMessage());
            }
        }

        if (request.getMedicalHistory() != null) {
            try {
                String oldMedicalHistory = patientUser.getMedicalHistory();
                String medicalHistoryJson = objectMapper.writeValueAsString(request.getMedicalHistory());
                log.debug("Converting medical history to JSON: {} -> {}", request.getMedicalHistory(), medicalHistoryJson);
                log.debug("Old medical history: {}", oldMedicalHistory);
                log.debug("New medical history: {}", medicalHistoryJson);
                log.debug("Are they different? {}", !medicalHistoryJson.equals(oldMedicalHistory));
                patientUser.setMedicalHistory(medicalHistoryJson);
                log.debug("Set medical history on patient entity - Current value: {}", patientUser.getMedicalHistory());
            } catch (JsonProcessingException e) {
                log.error("Error converting medical history to JSON: {}", e.getMessage());
            }
        }
        
        // Update additional fields
        if (request.getHeight() != null) {
            patientUser.setHeight(request.getHeight());
        }
        if (request.getWeight() != null) {
            patientUser.setWeight(request.getWeight());
        }
        if (request.getOccupation() != null) {
            patientUser.setOccupation(request.getOccupation());
        }
        if (request.getMaritalStatus() != null) {
            patientUser.setMaritalStatus(request.getMaritalStatus());
        }
        if (request.getAddress() != null) {
            patientUser.setAddress(request.getAddress());
        }
    }

}
