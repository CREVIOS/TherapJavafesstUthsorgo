package com.uthsorgo.entity.enums;

/**
 * Appointment status enumeration matching the PostgreSQL enum type.
 * 
 * @author Uthsorgo Team
 */
public enum AppointmentStatus {
    SCHEDULED,
    CONFIRMED,
    IN_PROGRESS,
    COMPLETED,
    CANCELLED,
    NO_SHOW
}