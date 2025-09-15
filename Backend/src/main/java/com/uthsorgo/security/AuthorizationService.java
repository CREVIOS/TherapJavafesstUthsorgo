package com.uthsorgo.security;

import com.uthsorgo.user.enums.UserRole;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;

import java.util.UUID;

/**
 * Service for authorization decisions that can be used in @PreAuthorize expressions.
 * 
 * @author Uthsorgo Team
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class AuthorizationService {

    /**
     * Check if the current user can access the specified user profile.
     * Allows if the user is:
     * - The owner of the profile (same user ID)
     * - An admin
     * - A provider (doctor) accessing a patient's profile
     * 
     * @param userId The ID of the user to be accessed
     * @return true if access is allowed, false otherwise
     */
    public boolean canAccessUserProfile(UUID userId) {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        
        // If not authenticated, deny access
        if (authentication == null || !authentication.isAuthenticated()) {
            return false;
        }
        
        // If principal is not UserPrincipal, deny access
        if (!(authentication.getPrincipal() instanceof UserPrincipal)) {
            return false;
        }
        
        UserPrincipal currentUser = (UserPrincipal) authentication.getPrincipal();
        
        // Allow if same user
        if (currentUser.getId().equals(userId)) {
            return true;
        }
        
        // Allow if admin
        if (currentUser.getRole() == UserRole.ADMIN) {
            return true;
        }
        
        // Allow if provider (doctor)
        if (currentUser.getRole() == UserRole.PROVIDER) {
            // Providers can access patient profiles
            return true;
        }
        
        // Deny access in all other cases
        return false;
    }
}
