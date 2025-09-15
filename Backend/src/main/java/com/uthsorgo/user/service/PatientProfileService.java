package com.uthsorgo.user.service;

import com.uthsorgo.user.PatientUser;
import com.uthsorgo.user.User;
import com.uthsorgo.user.dto.PatientProfileResponse;
import com.uthsorgo.user.dto.PatientProfileUpdateRequest;
import com.uthsorgo.user.enums.UserRole;
import com.uthsorgo.user.mapper.PatientMapper;
import com.uthsorgo.user.repository.PatientUserRepository;
import com.uthsorgo.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.Optional;
import java.util.UUID;

/**
 * Service for patient profile operations.
 */
@Service
@RequiredArgsConstructor
@Slf4j
@Transactional
public class PatientProfileService {

    private final UserRepository userRepository;
    private final PatientUserRepository patientUserRepository;
    private final PatientMapper patientMapper;
    private final ObjectMapper objectMapper;
    
    @PersistenceContext
    private EntityManager entityManager;

    /**
     * Get patient profile by user ID.
     *
     * @param userId the ID of the user
     * @return the patient profile response or empty if not found
     */
    @Transactional(readOnly = true)
    public Optional<PatientProfileResponse> getPatientProfile(UUID userId) {
        log.debug("Getting patient profile for user ID: {}", userId);
        
        Optional<PatientUser> patientUserOpt = patientUserRepository.findById(userId);
        
        return patientUserOpt.map(patientMapper::toResponse);
    }

    /**
     * Update patient profile.
     *
     * @param userId the ID of the user
     * @param request the update request
     * @return the updated patient profile or empty if not found
     */
    public Optional<PatientProfileResponse> updatePatientProfile(UUID userId, PatientProfileUpdateRequest request) {
        log.info("Updating patient profile for user ID: {}", userId);
        
        Optional<PatientUser> patientUserOpt = patientUserRepository.findById(userId);
        
        if (patientUserOpt.isEmpty()) {
            log.warn("Patient not found with ID: {}", userId);
            return Optional.empty();
        }
        
        PatientUser patientUser = patientUserOpt.get();
        
        // Update patient fields from request
        patientMapper.updateEntityFromRequest(request, patientUser);
        
        // For JSONB fields, use native query to ensure updates are persisted
        if (request.getMedicalHistory() != null) {
            try {
                String medicalHistoryJson = objectMapper.writeValueAsString(request.getMedicalHistory());
                entityManager.createNativeQuery("UPDATE patient_users SET medical_history = CAST(? AS JSONB) WHERE user_id = ?")
                    .setParameter(1, medicalHistoryJson)
                    .setParameter(2, userId)
                    .executeUpdate();
                log.debug("Updated medical_history via native query: {}", medicalHistoryJson);
            } catch (Exception e) {
                log.error("Error updating medical history with native query: {}", e.getMessage());
            }
        }
        
        if (request.getEmergencyContact() != null) {
            try {
                String emergencyContactJson = objectMapper.writeValueAsString(request.getEmergencyContact());
                entityManager.createNativeQuery("UPDATE patient_users SET emergency_contact = CAST(? AS JSONB) WHERE user_id = ?")
                    .setParameter(1, emergencyContactJson)
                    .setParameter(2, userId)
                    .executeUpdate();
                log.debug("Updated emergency_contact via native query: {}", emergencyContactJson);
            } catch (Exception e) {
                log.error("Error updating emergency contact with native query: {}", e.getMessage());
            }
        }
        
        entityManager.flush();
        entityManager.refresh(patientUser);
        
        // Save other fields normally
        PatientUser savedPatient = patientUserRepository.save(patientUser);
        log.info("Patient profile updated successfully for ID: {}", userId);
        
        // Log the saved data for debugging
        log.debug("Saved patient data - EmergencyContact: {}, MedicalHistory: {}, Allergies: {}", 
            savedPatient.getEmergencyContact(), savedPatient.getMedicalHistory(), savedPatient.getAllergies());
        
        return Optional.of(patientMapper.toResponse(savedPatient));
    }

    /**
     * Check if a user is a patient.
     *
     * @param userId the ID of the user
     * @return true if the user is a patient, false otherwise
     */
    @Transactional(readOnly = true)
    public boolean isUserPatient(UUID userId) {
        Optional<User> userOpt = userRepository.findById(userId);
        return userOpt.isPresent() && userOpt.get().getRole() == UserRole.PATIENT;
    }
}
