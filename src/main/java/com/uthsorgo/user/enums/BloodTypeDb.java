package com.uthsorgo.user.enums;

/**
 * Blood type enumeration for database storage.
 * This enum matches exactly with the PostgreSQL enum values in the database.
 * 
 * @author Uthsorgo Team
 */
public enum BloodTypeDb {
    A_PLUS("A+"),
    A_MINUS("A-"),
    B_PLUS("B+"),
    B_MINUS("B-"),
    AB_PLUS("AB+"),
    AB_MINUS("AB-"),
    O_PLUS("O+"),
    O_MINUS("O-");

    private final String dbValue;

    BloodTypeDb(String dbValue) {
        this.dbValue = dbValue;
    }

    public String getDbValue() {
        return dbValue;
    }

    @Override
    public String toString() {
        return dbValue;
    }
    
    /**
     * Converts a database value (e.g. "B+") to the corresponding enum constant (B_PLUS)
     * 
     * @param dbValue the database value to convert
     * @return the corresponding BloodTypeDb enum constant
     * @throws IllegalArgumentException if no matching enum constant is found
     */
    public static BloodTypeDb fromDbValue(String dbValue) {
        if (dbValue == null) {
            return null;
        }
        for (BloodTypeDb type : BloodTypeDb.values()) {
            if (type.getDbValue().equals(dbValue)) {
                return type;
            }
        }
        throw new IllegalArgumentException("No enum constant for database value: " + dbValue);
    }
}
