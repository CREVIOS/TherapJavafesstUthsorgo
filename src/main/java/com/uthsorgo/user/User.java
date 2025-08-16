package com.uthsorgo.user;

import com.uthsorgo.user.enums.UserRole;

/**
 * Product Interface for User Creation Factory Method Pattern
 * Defines the core contract that all user types must implement
 */
public interface User {
    
    // Essential Attributes getters
    String getUserId();
    String getEmail();
    String getName();
    UserRole getRole();
    Boolean getIsActive();
    
    // Core Methods defined in the design
    
    /**
     * Validates user-specific authentication requirements
     * Each concrete class implements role-specific validation
     * @return Boolean indicating validation success
     */
    Boolean validateCredentials();
    
    /**
     * Handles user authentication and session initialization
     * Updates login timestamp, initializes session data
     * Integrates with OAuth 2.0/JWT authentication system
     */
    void login();
}