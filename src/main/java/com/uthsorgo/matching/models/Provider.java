package com.uthsorgo.matching.models;

/**
 * Model class representing a healthcare provider
 * Used in patient-provider matching system
 */
public class Provider {
    
    private String providerId;
    private String name;
    private String specialty;
    private String location;
    private boolean isAvailable;
    private String contactInfo;
    private double rating;
    
    // Constructor
    public Provider() {
        this.providerId = "";
        this.name = "";
        this.specialty = "";
        this.location = "";
        this.isAvailable = false;
        this.contactInfo = "";
        this.rating = 0.0;
    }
    
    public Provider(String providerId, String name, String specialty, String location, 
                   boolean isAvailable, String contactInfo, double rating) {
        this.providerId = providerId != null ? providerId : "";
        this.name = name != null ? name : "";
        this.specialty = specialty != null ? specialty : "";
        this.location = location != null ? location : "";
        this.isAvailable = isAvailable;
        this.contactInfo = contactInfo != null ? contactInfo : "";
        this.rating = rating;
    }
    
    // Getters and Setters
    public String getProviderId() {
        return providerId;
    }
    
    public void setProviderId(String providerId) {
        this.providerId = providerId != null ? providerId : "";
    }
    
    public String getName() {
        return name;
    }
    
    public void setName(String name) {
        this.name = name != null ? name : "";
    }
    
    public String getSpecialty() {
        return specialty;
    }
    
    public void setSpecialty(String specialty) {
        this.specialty = specialty != null ? specialty : "";
    }
    
    public String getLocation() {
        return location;
    }
    
    public void setLocation(String location) {
        this.location = location != null ? location : "";
    }
    
    public boolean isAvailable() {
        return isAvailable;
    }
    
    public void setAvailable(boolean available) {
        isAvailable = available;
    }
    
    public String getContactInfo() {
        return contactInfo;
    }
    
    public void setContactInfo(String contactInfo) {
        this.contactInfo = contactInfo != null ? contactInfo : "";
    }
    
    public double getRating() {
        return rating;
    }
    
    public void setRating(double rating) {
        this.rating = rating;
    }
}