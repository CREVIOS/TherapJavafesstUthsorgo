package com.uthsorgo.user;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.uthsorgo.security.AuthorizationService;
import com.uthsorgo.security.UserPrincipal;
import com.uthsorgo.user.controller.UserController;
import com.uthsorgo.user.dto.UserCreateRequest;
import com.uthsorgo.user.dto.UserResponse;
import com.uthsorgo.user.dto.UserUpdateRequest;
import com.uthsorgo.user.enums.UserRole;
import com.uthsorgo.user.mapper.UserMapper;
import com.uthsorgo.user.service.UserService;
import org.junit.jupiter.api.Test;
import org.mockito.Mockito;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.context.annotation.ComponentScan;
import org.springframework.context.annotation.FilterType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.web.servlet.MockMvc;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.hasSize;
import static org.mockito.ArgumentMatchers.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;

@WebMvcTest(controllers = UserController.class, excludeFilters = {
    @ComponentScan.Filter(type = FilterType.REGEX, pattern = "com.uthsorgo.security.*"),
    @ComponentScan.Filter(type = FilterType.ASSIGNABLE_TYPE, classes = {
        com.uthsorgo.config.SecurityConfig.class,
        com.uthsorgo.config.JpaAuditingConfig.class
    })
})
class UserControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @MockBean
    private UserService userService;

    @MockBean
    private UserMapper userMapper;

    @MockBean
    private AuthorizationService authorizationService;

    @MockBean
    private JdbcTemplate jdbcTemplate;

    private User sampleUser(UUID id, String email, String name, UserRole role) {
        User u = new User();
        u.setId(id);
        u.setEmail(email);
        u.setName(name);
        u.setRole(role);
        return u;
    }

    private UserResponse sampleResponse(UUID id, String email, String name, UserRole role) {
        UserResponse r = new UserResponse();
        r.setId(id);
        r.setEmail(email);
        r.setName(name);
        r.setRole(role);
        return r;
    }

    @Test
    @WithMockUser(roles = { "ADMIN" })
    void createUser_shouldReturn201() throws Exception {
        UserCreateRequest req = new UserCreateRequest();
        req.setEmail("john@example.com");
        req.setName("John");
        req.setRole(UserRole.PATIENT);

        User saved = sampleUser(UUID.randomUUID(), req.getEmail(), req.getName(), req.getRole());
        UserResponse resp = sampleResponse(saved.getId(), saved.getEmail(), saved.getName(), saved.getRole());

        Mockito.when(userMapper.toEntity(any(UserCreateRequest.class))).thenReturn(saved);
        Mockito.when(userService.createUser(any(User.class))).thenReturn(saved);
        Mockito.when(userMapper.toResponse(saved)).thenReturn(resp);

        mockMvc.perform(post("/users")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(req))
                .with(csrf()))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.email").value("john@example.com"))
                .andExpect(jsonPath("$.role").value("PATIENT"));
    }

    @Test
    @WithMockUser
    void getOwnOrById_shouldReturn200() throws Exception {
        UUID id = UUID.randomUUID();
        User u = sampleUser(id, "me@example.com", "Me", UserRole.PATIENT);
        UserResponse r = sampleResponse(id, u.getEmail(), u.getName(), u.getRole());
        Mockito.when(userService.findById(eq(id))).thenReturn(Optional.of(u));
        Mockito.when(userMapper.toResponse(eq(u))).thenReturn(r);
        Mockito.when(authorizationService.canAccessUserProfile(any(UUID.class))).thenReturn(true);

        mockMvc.perform(get("/users/" + id))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(id.toString()));
    }

    @Test
    @WithMockUser
    void getUserById_shouldReturn404_whenNotFound() throws Exception {
        UUID id = UUID.randomUUID();
        Mockito.when(userService.findById(eq(id))).thenReturn(Optional.empty());
        Mockito.when(authorizationService.canAccessUserProfile(eq(id))).thenReturn(true);

        mockMvc.perform(get("/users/" + id))
                .andExpect(status().isNotFound());
    }

    @Test
    @WithMockUser
    void updateUser_shouldReturn200() throws Exception {
        UUID id = UUID.randomUUID();
        UserUpdateRequest req = new UserUpdateRequest();
        req.setName("New Name");
        User u = sampleUser(id, "me@example.com", "Old Name", UserRole.PATIENT);
        User updated = sampleUser(id, "me@example.com", "New Name", UserRole.PATIENT);
        UserResponse r = sampleResponse(id, updated.getEmail(), updated.getName(), updated.getRole());

        Mockito.when(userService.findById(eq(id))).thenReturn(Optional.of(u));
        Mockito.doAnswer(inv -> {
            u.setName(req.getName());
            return null;
        }).when(userMapper).updateEntityFromRequest(eq(req), eq(u));
        Mockito.when(userService.updateUser(eq(u))).thenReturn(updated);
        Mockito.when(userMapper.toResponse(eq(updated))).thenReturn(r);
        Mockito.when(authorizationService.canAccessUserProfile(eq(id))).thenReturn(true);

        mockMvc.perform(put("/users/" + id)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(req))
                .with(csrf()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("New Name"));
    }

    @Test
    @WithMockUser(roles = { "ADMIN" })
    void deleteUser_shouldReturn204_whenExists() throws Exception {
        UUID id = UUID.randomUUID();
        Mockito.when(userService.existsActiveUser(eq(id))).thenReturn(true);

        mockMvc.perform(delete("/users/" + id)
                .with(csrf()))
                .andExpect(status().isNoContent());
    }

    @Test
    @WithMockUser(roles = { "ADMIN" })
    void getAllUsers_shouldReturnPaged() throws Exception {
        User u = sampleUser(UUID.randomUUID(), "a@example.com", "A", UserRole.PATIENT);
        UserResponse r = sampleResponse(u.getId(), u.getEmail(), u.getName(), u.getRole());
        Page<User> page = new PageImpl<>(List.of(u), PageRequest.of(0, 20), 1);

        Mockito.when(userService.getAllUsers(any(PageRequest.class))).thenReturn(page);
        Mockito.when(userMapper.toResponse(any(User.class))).thenReturn(r);

        mockMvc.perform(get("/users"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content", hasSize(1)))
                .andExpect(jsonPath("$.content[0].email").value("a@example.com"));
    }

    @Test
    @WithMockUser(roles = { "ADMIN" })
    void searchUsers_shouldReturnPaged() throws Exception {
        User u = sampleUser(UUID.randomUUID(), "b@example.com", "B", UserRole.PROVIDER);
        UserResponse r = sampleResponse(u.getId(), u.getEmail(), u.getName(), u.getRole());
        Page<User> page = new PageImpl<>(List.of(u), PageRequest.of(0, 20), 1);

        Mockito.when(userService.searchUsers(eq("b"), any(PageRequest.class))).thenReturn(page);
        Mockito.when(userMapper.toResponse(any(User.class))).thenReturn(r);

        mockMvc.perform(get("/users/search").param("q", "b"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content", hasSize(1)))
                .andExpect(jsonPath("$.content[0].name").value("B"));
    }

    @Test
    @WithMockUser(roles = { "ADMIN" })
    void activateDeactivateBatchAndStats_shouldWork() throws Exception {
        UUID id1 = UUID.randomUUID();
        UUID id2 = UUID.randomUUID();

        Mockito.when(userService.findById(eq(id1)))
                .thenReturn(Optional.of(sampleUser(id1, "x@x", "X", UserRole.PATIENT)));
        Mockito.when(userService.findById(eq(id2)))
                .thenReturn(Optional.of(sampleUser(id2, "y@y", "Y", UserRole.PROVIDER)));

        Mockito.when(userService.getUserCountByRole(any(UserRole.class))).thenReturn(5L);
        Mockito.when(userService.getTotalActiveUserCount()).thenReturn(10L);
        Mockito.when(userService.getRecentlyRegisteredUsers()).thenReturn(List.of());
        Mockito.when(userService.getUsersWithIncompleteProfiles()).thenReturn(List.of());

        mockMvc.perform(post("/users/" + id1 + "/activate")
                .with(csrf()))
                .andExpect(status().isOk());
        mockMvc.perform(post("/users/" + id2 + "/deactivate")
                .with(csrf()))
                .andExpect(status().isOk());

        mockMvc.perform(post("/users/batch/activate")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(List.of(id1, id2)))
                .with(csrf()))
                .andExpect(status().isOk());

        mockMvc.perform(post("/users/batch/deactivate")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(List.of(id1, id2)))
                .with(csrf()))
                .andExpect(status().isOk());

        mockMvc.perform(get("/users/statistics"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalActiveUsers").value(10));
    }
}
