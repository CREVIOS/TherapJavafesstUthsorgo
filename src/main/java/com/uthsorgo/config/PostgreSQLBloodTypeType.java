package com.uthsorgo.config;

import org.hibernate.engine.spi.SharedSessionContractImplementor;
import org.hibernate.usertype.UserType;
import com.uthsorgo.user.enums.BloodType;

import java.io.Serializable;
import java.sql.*;

/**
 * Custom Hibernate UserType for PostgreSQL blood_type enum.
 * Handles explicit casting to PostgreSQL enum type.
 */
public class PostgreSQLBloodTypeType implements UserType<BloodType> {

    @Override
    public int getSqlType() {
        return Types.OTHER;
    }

    @Override
    public Class<BloodType> returnedClass() {
        return BloodType.class;
    }

    @Override
    public boolean equals(BloodType x, BloodType y) {
        return x == y;
    }

    @Override
    public int hashCode(BloodType x) {
        return x == null ? 0 : x.hashCode();
    }

    @Override
    public BloodType nullSafeGet(ResultSet rs, int position, SharedSessionContractImplementor session, Object owner) throws SQLException {
        String value = rs.getString(position);
        if (value == null) {
            return null;
        }
        try {
            return BloodType.fromDisplayName(value);
        } catch (IllegalArgumentException e) {
            return null;
        }
    }

    @Override
    public void nullSafeSet(PreparedStatement st, BloodType value, int index, SharedSessionContractImplementor session) throws SQLException {
        if (value == null) {
            st.setNull(index, Types.OTHER);
        } else {
            // Explicitly cast the string to PostgreSQL enum
            st.setObject(index, value.getDisplayName(), Types.OTHER);
        }
    }

    @Override
    public BloodType deepCopy(BloodType value) {
        return value;
    }

    @Override
    public boolean isMutable() {
        return false;
    }

    @Override
    public Serializable disassemble(BloodType value) {
        return value;
    }

    @Override
    public BloodType assemble(Serializable cached, Object owner) {
        return (BloodType) cached;
    }
}