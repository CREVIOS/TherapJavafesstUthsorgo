package com.uthsorgo.security;

import com.uthsorgo.user.enums.UserRole;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;

import java.util.Collection;
import java.util.List;
import java.util.UUID;

/**
 * UserPrincipal implementation of UserDetails for Spring Security.
 * 
 * This class represents the authenticated user in the security context
 * and provides user information for authorization decisions.
 * 
 * @author Uthsorgo Team
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class UserPrincipal implements UserDetails {

    private UUID id;
    private String email;
    private String name;
    private String password;
    private UserRole role;
    private boolean isActive;

    @Override
    public Collection<? extends GrantedAuthority> getAuthorities() {
        return List.of(new SimpleGrantedAuthority("ROLE_" + role.name()));
    }

    @Override
    public String getPassword() {
        return password;
    }

    @Override
    public String getUsername() {
        return email;
    }

    @Override
    public boolean isAccountNonExpired() {
        return true;
    }

    @Override
    public boolean isAccountNonLocked() {
        return true;
    }

    @Override
    public boolean isCredentialsNonExpired() {
        return true;
    }

    @Override
    public boolean isEnabled() {
        return isActive;
    }

    /**
     * Factory method to create UserPrincipal from User entity.
     */
    public static UserPrincipal create(UUID id, String email, String name, String password, UserRole role,
            boolean isActive) {
        return UserPrincipal.builder()
                .id(id)
                .email(email)
                .name(name)
                .password(password)
                .role(role)
                .isActive(isActive)
                .build();
    }
}
