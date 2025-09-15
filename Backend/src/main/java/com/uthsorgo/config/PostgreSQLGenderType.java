package com.uthsorgo.config;

import org.hibernate.engine.spi.SharedSessionContractImplementor;
import org.hibernate.usertype.UserType;
import com.uthsorgo.user.enums.Gender;

import java.io.Serializable;
import java.sql.*;

/**
 * Custom Hibernate UserType for PostgreSQL gender enum.
 * Handles explicit casting to PostgreSQL enum type.
 */
public class PostgreSQLGenderType implements UserType<Gender> {

    @Override
    public int getSqlType() {
        return Types.OTHER;
    }

    @Override
    public Class<Gender> returnedClass() {
        return Gender.class;
    }

    @Override
    public boolean equals(Gender x, Gender y) {
        return x == y;
    }

    @Override
    public int hashCode(Gender x) {
        return x == null ? 0 : x.hashCode();
    }

    @Override
    public Gender nullSafeGet(ResultSet rs, int position, SharedSessionContractImplementor session, Object owner) throws SQLException {
        String value = rs.getString(position);
        if (value == null) {
            return null;
        }
        try {
            return Gender.valueOf(value);
        } catch (IllegalArgumentException e) {
            return null;
        }
    }

    @Override
    public void nullSafeSet(PreparedStatement st, Gender value, int index, SharedSessionContractImplementor session) throws SQLException {
        if (value == null) {
            st.setNull(index, Types.OTHER);
        } else {
            // Explicitly cast the string to PostgreSQL enum
            st.setObject(index, value.name(), Types.OTHER);
        }
    }

    @Override
    public Gender deepCopy(Gender value) {
        return value;
    }

    @Override
    public boolean isMutable() {
        return false;
    }

    @Override
    public Serializable disassemble(Gender value) {
        return value;
    }

    @Override
    public Gender assemble(Serializable cached, Object owner) {
        return (Gender) cached;
    }
}