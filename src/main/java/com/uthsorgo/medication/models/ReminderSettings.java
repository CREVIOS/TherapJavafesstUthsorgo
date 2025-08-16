package com.uthsorgo.medication.models;

import java.time.LocalTime;
import java.util.ArrayList;
import java.util.List;

/**
 * Model class representing medication reminder settings
 * Notification timing and methods for medication management
 */
public class ReminderSettings {
    
    private List<LocalTime> reminderTimes;
    private List<String> reminderMethods;
    private boolean prayerTimeAlignment;
    private boolean mealTimeAlignment;
    private int advanceNoticeMinutes;
    private boolean familyNotifications;
    private String customMessage;
    
    // Constructor
    public ReminderSettings() {
        this.reminderTimes = new ArrayList<>();
        this.reminderMethods = new ArrayList<>();
        this.prayerTimeAlignment = false;
        this.mealTimeAlignment = false;
        this.advanceNoticeMinutes = 15;
        this.familyNotifications = false;
        this.customMessage = "";
    }
    
    public ReminderSettings(List<LocalTime> reminderTimes, List<String> reminderMethods,
                           boolean prayerTimeAlignment, boolean mealTimeAlignment,
                           int advanceNoticeMinutes, boolean familyNotifications, String customMessage) {
        this.reminderTimes = reminderTimes != null ? new ArrayList<>(reminderTimes) : new ArrayList<>();
        this.reminderMethods = reminderMethods != null ? new ArrayList<>(reminderMethods) : new ArrayList<>();
        this.prayerTimeAlignment = prayerTimeAlignment;
        this.mealTimeAlignment = mealTimeAlignment;
        this.advanceNoticeMinutes = advanceNoticeMinutes;
        this.familyNotifications = familyNotifications;
        this.customMessage = customMessage != null ? customMessage : "";
    }
    
    // Getters and Setters
    public List<LocalTime> getReminderTimes() {
        return reminderTimes;
    }
    
    public void setReminderTimes(List<LocalTime> reminderTimes) {
        this.reminderTimes = reminderTimes != null ? new ArrayList<>(reminderTimes) : new ArrayList<>();
    }
    
    public List<String> getReminderMethods() {
        return reminderMethods;
    }
    
    public void setReminderMethods(List<String> reminderMethods) {
        this.reminderMethods = reminderMethods != null ? new ArrayList<>(reminderMethods) : new ArrayList<>();
    }
    
    public boolean isPrayerTimeAlignment() {
        return prayerTimeAlignment;
    }
    
    public void setPrayerTimeAlignment(boolean prayerTimeAlignment) {
        this.prayerTimeAlignment = prayerTimeAlignment;
    }
    
    public boolean isMealTimeAlignment() {
        return mealTimeAlignment;
    }
    
    public void setMealTimeAlignment(boolean mealTimeAlignment) {
        this.mealTimeAlignment = mealTimeAlignment;
    }
    
    public int getAdvanceNoticeMinutes() {
        return advanceNoticeMinutes;
    }
    
    public void setAdvanceNoticeMinutes(int advanceNoticeMinutes) {
        this.advanceNoticeMinutes = advanceNoticeMinutes;
    }
    
    public boolean isFamilyNotifications() {
        return familyNotifications;
    }
    
    public void setFamilyNotifications(boolean familyNotifications) {
        this.familyNotifications = familyNotifications;
    }
    
    public String getCustomMessage() {
        return customMessage;
    }
    
    public void setCustomMessage(String customMessage) {
        this.customMessage = customMessage != null ? customMessage : "";
    }
}