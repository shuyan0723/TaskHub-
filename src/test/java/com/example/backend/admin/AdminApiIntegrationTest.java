package com.example.backend.admin;

import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.nio.charset.StandardCharsets;
import java.util.Map;
import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;

import com.example.backend.support.ApiIntegrationTestSupport;
import com.example.backend.user.User;
import com.example.backend.user.UserRepository;
import com.example.backend.user.UserRole;
import com.fasterxml.jackson.databind.JsonNode;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class AdminApiIntegrationTest extends ApiIntegrationTestSupport {

    @Autowired
    private UserRepository userRepository;

    @Test
    void adminEndpointsRequireAdminRole() throws Exception {
        mockMvc.perform(get("/api/admin/users"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value(40100));

        String normalToken = registerAndGetToken(uniqueUsername());

        mockMvc.perform(get("/api/admin/users")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + normalToken))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value(40300));

        mockMvc.perform(get("/api/admin/tasks")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + normalToken))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value(40300));
    }

    @Test
    void adminCanListUsersWithKeywordAndPagination() throws Exception {
        String adminToken = registerAdminAndGetToken(uniqueUsername());
        String prefix = "ux" + UUID.randomUUID().toString().replace("-", "").substring(0, 8);
        register(prefix + "0");
        register(prefix + "1");
        register(prefix + "2");

        mockMvc.perform(get("/api/admin/users")
                        .param("keyword", prefix)
                        .param("page", "0")
                        .param("size", "2")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.page").value(0))
                .andExpect(jsonPath("$.data.size").value(2))
                .andExpect(jsonPath("$.data.totalElements").value(3))
                .andExpect(jsonPath("$.data.totalPages").value(2))
                .andExpect(jsonPath("$.data.content", hasSize(2)))
                .andExpect(jsonPath("$.data.content[0].passwordHash").doesNotExist());

        mockMvc.perform(get("/api/admin/users")
                        .param("keyword", prefix)
                        .param("page", "1")
                        .param("size", "2")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.content", hasSize(1)));
    }

    @Test
    void adminCanListAllTasksAndFilterByUser() throws Exception {
        String adminToken = registerAdminAndGetToken(uniqueUsername());
        String ownerA = uniqueUsername();
        String ownerB = uniqueUsername();
        String tokenA = registerAndGetToken(ownerA);
        String tokenB = registerAndGetToken(ownerB);
        long userIdA = userRepository.findByUsername(ownerA).orElseThrow().getId();

        String marker = "mk" + UUID.randomUUID().toString().replace("-", "").substring(0, 8);
        createTask(tokenA, Map.of("title", marker + " a1"));
        createTask(tokenA, Map.of("title", marker + " a2"));
        createTask(tokenB, Map.of("title", marker + " b1"));

        mockMvc.perform(get("/api/admin/tasks")
                        .param("keyword", marker)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.totalElements").value(3));

        mockMvc.perform(get("/api/admin/tasks")
                        .param("keyword", marker)
                        .param("userId", String.valueOf(userIdA))
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.totalElements").value(2))
                .andExpect(jsonPath("$.data.content[0].userId").value((int) userIdA));
    }

    @Test
    void adminCanDeleteAnyTask() throws Exception {
        String ownerToken = registerAndGetToken(uniqueUsername());
        String adminToken = registerAdminAndGetToken(uniqueUsername());
        long taskId = createTask(ownerToken, Map.of("title", "task to moderate"));

        mockMvc.perform(delete("/api/admin/tasks/{id}", taskId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(0));

        mockMvc.perform(get("/api/tasks/{id}", taskId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + ownerToken))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value(40400));

        mockMvc.perform(delete("/api/admin/tasks/{id}", 999999)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value(40400));
    }

    @Test
    void adminCanChangeUserRole() throws Exception {
        String adminUsername = uniqueUsername();
        String adminToken = registerAdminAndGetToken(adminUsername);
        long adminId = userRepository.findByUsername(adminUsername).orElseThrow().getId();

        String targetUsername = uniqueUsername();
        String targetToken = registerAndGetToken(targetUsername);
        long targetId = userRepository.findByUsername(targetUsername).orElseThrow().getId();

        mockMvc.perform(patch("/api/admin/users/{id}/role", targetId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"role\":\"ADMIN\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.role").value("ADMIN"));

        // 角色已更新为 ADMIN：旧 token 下次请求时也会按数据库里的角色生效
        mockMvc.perform(get("/api/admin/users")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + targetToken))
                .andExpect(status().isOk());

        mockMvc.perform(patch("/api/admin/users/{id}/role", targetId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"role\":\"USER\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.role").value("USER"));

        mockMvc.perform(get("/api/admin/users")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + targetToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(patch("/api/admin/users/{id}/role", adminId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"role\":\"USER\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value(40000))
                .andExpect(jsonPath("$.message").value("不能取消自己的管理员角色"));
    }

    private String registerAdminAndGetToken(String username) throws Exception {
        register(username);
        User user = userRepository.findByUsername(username).orElseThrow();
        user.setRole(UserRole.ADMIN);
        userRepository.saveAndFlush(user);
        return loginAndGetToken(username, DEFAULT_PASSWORD);
    }

    private long createTask(String token, Map<String, ?> body) throws Exception {
        String response = mockMvc.perform(post("/api/tasks")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(body)))
                .andExpect(status().isCreated())
                .andReturn()
                .getResponse()
                .getContentAsString(StandardCharsets.UTF_8);
        JsonNode root = objectMapper.readTree(response);
        return root.path("data").path("id").asLong();
    }
}
