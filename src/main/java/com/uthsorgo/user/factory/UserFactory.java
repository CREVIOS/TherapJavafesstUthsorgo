package com.uthsorgo.user.factory;

import com.uthsorgo.user.User;
import java.util.Map;

/**
 * Abstract Creator for User Creation Factory Method Pattern
 * Defines the factory method and template method for user registration
 */
public abstract class UserFactory {
    
    /**
     * Factory Method - Abstract method implemented by concrete creators
     * Core factory method that concrete creators override
     * @param userData Map containing user data for creation
     * @return User instance of appropriate type
     */
    public abstract User createUser(Map<String, String> userData);
    
    /**
     * Template Method - Orchestrates user creation process
     * Contains the core registration workflow independent of user type
     * @param userData Map containing user data for registration
     * @return Registered User instance
     */
    public User registerUser(Map<String, String> userData) {
        // Template method process:
        // 1. Validate input
        if (!validateInput(userData)) {
            throw new IllegalArgumentException("Invalid user data provided");
        }
        
        // 2. Create user using factory method
        User user = createUser(userData);
        
        // 3. Save to database
        saveToDatabase(user);
        
        // 4. Send notification
        sendNotification(user);
        
        return user;
    }
    
    /**
     * Common input validation before user creation
     * Checks required fields, format validation, duplicate email checking
     * @param userData Map containing user data to validate
     * @return Boolean indicating validation success
     */
    protected Boolean validateInput(Map<String, String> userData) {
        // TODO: Implement common input validation logic
        // - Check required fields (email, name, etc.)
        // - Validate email format
        // - Check for duplicate emails in database
        // - Validate data format and constraints
        
        if (userData == null || userData.isEmpty()) {
            return false;
        }
        
        // Check required fields
        String[] requiredFields = {"email", "name"};
        for (String field : requiredFields) {
            if (!userData.containsKey(field) || userData.get(field) == null || userData.get(field).trim().isEmpty()) {
                return false;
            }
        }
        
        return true;
    }
    
    /**
     * Saves user to database
     * @param user User instance to save
     */
    protected void saveToDatabase(User user) {
        // TODO: Implement database persistence logic
        // - Connect to database
        // - Insert user record
        // - Handle database exceptions
        System.out.println("Saving user to database: " + user.getEmail());
    }
    
    /**
     * Sends notification after user creation
     * @param user User instance for notification
     */
    protected void sendNotification(User user) {
        // TODO: Implement notification sending logic
        // - Send welcome email
        // - Send SMS verification if applicable
        // - Log notification activity
        System.out.println("Sending welcome notification to: " + user.getEmail());
    }
}