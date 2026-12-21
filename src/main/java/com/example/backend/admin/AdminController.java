package com.example.backend.admin;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.example.backend.admin.dto.UpdateUserRoleRequest;
import com.example.backend.common.ApiResponse;
import com.example.backend.common.BusinessException;
import com.example.backend.common.ErrorCode;
import com.example.backend.common.PageResponse;
import com.example.backend.config.OpenApiConfig;
import com.example.backend.security.LoginUser;
import com.example.backend.task.TaskPriority;
import com.example.backend.task.TaskStatus;
import com.example.backend.task.dto.TaskResponse;
import com.example.backend.user.dto.UserResponse;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;

/**
 * 管理员专用接口：
 * - GET    /api/admin/users             分页查询用户
 * - PATCH  /api/admin/users/{id}/role   修改用户角色
 * - GET    /api/admin/tasks             分页查询所有任务
 * - DELETE /api/admin/tasks/{id}        删除任意任务
 */
@RestController
@RequestMapping("/api/admin")
@Tag(name = "管理员", description = "管理员专用的用户与任务管理接口")
@SecurityRequirement(name = OpenApiConfig.BEARER_AUTH)
@PreAuthorize("hasRole('ADMIN')")
public class AdminController {

    private final AdminService adminService;

    public AdminController(AdminService adminService) {
        this.adminService = adminService;
    }

    @Operation(summary = "分页查询用户")
    @GetMapping("/users")
    public ApiResponse<PageResponse<UserResponse>> listUsers(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(required = false) String keyword) {
        return ApiResponse.ok(adminService.listUsers(page, size, keyword));
    }

    @Operation(summary = "修改用户角色")
    @PatchMapping("/users/{id}/role")
    public ApiResponse<UserResponse> updateRole(
            @Parameter(hidden = true) @AuthenticationPrincipal LoginUser loginUser,
            @PathVariable Long id,
            @Valid @RequestBody UpdateUserRoleRequest request) {
        return ApiResponse.ok(adminService.updateRole(requireUserId(loginUser), id, request.getRole()));
    }

    @Operation(summary = "分页查询所有任务")
    @GetMapping("/tasks")
    public ApiResponse<PageResponse<TaskResponse>> listTasks(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(required = false) Long userId,
            @RequestParam(required = false) TaskStatus status,
            @RequestParam(required = false) TaskPriority priority,
            @RequestParam(required = false) String keyword,
            @RequestParam(defaultValue = "createdAt") String sortBy,
            @RequestParam(defaultValue = "desc") String sortDir) {
        return ApiResponse.ok(adminService.listTasks(
                userId, page, size, status, priority, keyword, sortBy, sortDir));
    }

    @Operation(summary = "删除任意任务")
    @DeleteMapping("/tasks/{id}")
    public ApiResponse<Void> deleteTask(@PathVariable Long id) {
        adminService.deleteTask(id);
        return ApiResponse.ok();
    }

    private Long requireUserId(LoginUser loginUser) {
        if (loginUser == null) {
            throw new BusinessException(ErrorCode.UNAUTHORIZED);
        }
        return loginUser.getUserId();
    }
}
