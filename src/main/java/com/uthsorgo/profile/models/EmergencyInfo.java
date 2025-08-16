package com.uthsorgo.profile.models;

import java.util.ArrayList;
import java.util.List;

/**
 * Model class representing emergency contact information
 * Contains emergency contacts and critical medical alerts
 */
public class EmergencyInfo {
    
    private List<Contact> emergencyContacts;
    private String bloodType;
    private List<String> criticalAllergies;
    private String emergencyMedicalConditions;
    private String emergencyInstructions;
    
    // Constructor
    public EmergencyInfo() {
        this.emergencyContacts = new ArrayList<>();
        this.bloodType = "";
        this.criticalAllergies = new ArrayList<>();
        this.emergencyMedicalConditions = "";
        this.emergencyInstructions = "";
    }
    
    public EmergencyInfo(List<Contact> emergencyContacts, String bloodType, 
                        List<String> criticalAllergies, String emergencyMedicalConditions, 
                        String emergencyInstructions) {
        this.emergencyContacts = emergencyContacts != null ? new ArrayList<>(emergencyContacts) : new ArrayList<>();
        this.bloodType = bloodType != null ? bloodType : "";
        this.criticalAllergies = criticalAllergies != null ? new ArrayList<>(criticalAllergies) : new ArrayList<>();
        this.emergencyMedicalConditions = emergencyMedicalConditions != null ? emergencyMedicalConditions : "";
        this.emergencyInstructions = emergencyInstructions != null ? emergencyInstructions : "";
    }
    
    // Getters and Setters
    public List<Contact> getEmergencyContacts() {
        return emergencyContacts;
    }
    
    public void setEmergencyContacts(List<Contact> emergencyContacts) {
        this.emergencyContacts = emergencyContacts != null ? new ArrayList<>(emergencyContacts) : new ArrayList<>();
    }
    
    public String getBloodType() {
        return bloodType;
    }
    
    public void setBloodType(String bloodType) {
        this.bloodType = bloodType != null ? bloodType : "";
    }
    
    public List<String> getCriticalAllergies() {
        return criticalAllergies;
    }
    
    public void setCriticalAllergies(List<String> criticalAllergies) {
        this.criticalAllergies = criticalAllergies != null ? new ArrayList<>(criticalAllergies) : new ArrayList<>();
    }
    
    public String getEmergencyMedicalConditions() {
        return emergencyMedicalConditions;
    }
    
    public void setEmergencyMedicalConditions(String emergencyMedicalConditions) {
        this.emergencyMedicalConditions = emergencyMedicalConditions != null ? emergencyMedicalConditions : "";
    }
    
    public String getEmergencyInstructions() {
        return emergencyInstructions;
    }
    
    public void setEmergencyInstructions(String emergencyInstructions) {
        this.emergencyInstructions = emergencyInstructions != null ? emergencyInstructions : "";
    }
    
    /**
     * Inner class representing a contact person
     */
    public static class Contact {
        private String name;
        private String relationship;
        private String phone;
        private String email;
        
        public Contact(String name, String relationship, String phone, String email) {
            this.name = name;
            this.relationship = relationship;
            this.phone = phone;
            this.email = email;
        }
        
        // Getters and Setters
        public String getName() { return name; }
        public void setName(String name) { this.name = name; }
        
        public String getRelationship() { return relationship; }
        public void setRelationship(String relationship) { this.relationship = relationship; }
        
        public String getPhone() { return phone; }
        public void setPhone(String phone) { this.phone = phone; }
        
        public String getEmail() { return email; }
        public void setEmail(String email) { this.email = email; }
    }
}