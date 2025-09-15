package com.uthsorgo.user.enums;

/**
 * Blood type enumeration matching the PostgreSQL enum type.
 * 
 * @author Uthsorgo Team
 */
public enum BloodType {
    A_POSITIVE("A+"),
    A_NEGATIVE("A-"),
    B_POSITIVE("B+"),
    B_NEGATIVE("B-"),
    AB_POSITIVE("AB+"),
    AB_NEGATIVE("AB-"),
    O_POSITIVE("O+"),
    O_NEGATIVE("O-");

    private final String displayName;

    BloodType(String displayName) {
        this.displayName = displayName;
    }

    public String getDisplayName() {
        return displayName;
    }

    @Override
    public String toString() {
        return displayName;
    }
    
    /**
     * Converts a display name (e.g. "B+") to the corresponding enum constant (B_POSITIVE)
     * 
     * @param displayName the display name to convert
     * @return the corresponding BloodType enum constant
     * @throws IllegalArgumentException if no matching enum constant is found
     */
    public static BloodType fromDisplayName(String displayName) {
        if (displayName == null) {
            return null;
        }
        for (BloodType type : BloodType.values()) {
            if (type.getDisplayName().equals(displayName)) {
                return type;
            }
        }
        throw new IllegalArgumentException("No enum constant for display name: " + displayName);
    }
}