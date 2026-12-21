package com.example.backend.task;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.example.backend.common.ApiResponse;
import com.example.backend.common.BusinessException;
import com.example.backend.common.ErrorCode;
import com.example.backend.common.PageResponse;
import com.example.backend.config.OpenApiConfig;
import com.example.backend.security.LoginUser;
import com.example.backend.task.dto.TaskCreateRequest;
import com.example.backend.task.dto.TaskResponse;
import com.example.backend.task.dto.TaskUpdateRequest;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;

/**
 * 任务接口，全部需要登录：
 * - POST   /api/tasks       创建任务
 * - GET    /api/tasks       我的任务列表
 * - GET    /api/tasks/{id}  任务详情
 * - PATCH  /api/tasks/{id}  修改任务（只改传入的字段）
 * - DELETE /api/tasks/{id}  删除任务
 */
@RestController
@RequestMapping("/api/tasks")
@Tag(name = "任务", description = "任务的增删改查、分页、筛选、搜索和排序")
@SecurityRequirement(name = OpenApiConfig.BEARER_AUTH)
public class TaskController {

    private final TaskService taskService;

    public TaskController(TaskService taskService) {
        this.taskService = taskService;
    }

    @Operation(summary = "创建任务")
    @PostMapping
    public ResponseEntity<ApiResponse<TaskResponse>> create(@Parameter(hidden = true) @AuthenticationPrincipal LoginUser loginUser,
                                                            @Valid @RequestBody TaskCreateRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok(taskService.create(requireUserId(loginUser), request)));
    }

    @Operation(summary = "查询我的任务列表")
    @GetMapping
    public ApiResponse<PageResponse<TaskResponse>> list(@Parameter(hidden = true) @AuthenticationPrincipal LoginUser loginUser,
                                                        @RequestParam(defaultValue = "0") int page,
                                                        @RequestParam(defaultValue = "10") int size,
                                                        @RequestParam(required = false) TaskStatus status,
                                                        @RequestParam(required = false) TaskPriority priority,
                                                        @RequestParam(required = false) String keyword,
                                                        @RequestParam(defaultValue = "createdAt") String sortBy,
                                                        @RequestParam(defaultValue = "desc") String sortDir) {
        return ApiResponse.ok(taskService.search(requireUserId(loginUser), page, size,
                status, priority, keyword, sortBy, sortDir));
    }

    @Operation(summary = "查询任务详情")
    @GetMapping("/{id}")
    public ApiResponse<TaskResponse> get(@Parameter(hidden = true) @AuthenticationPrincipal LoginUser loginUser,
                                         @PathVariable Long id) {
        return ApiResponse.ok(taskService.get(requireUserId(loginUser), id));
    }

    @Operation(summary = "修改任务")
    @PatchMapping("/{id}")
    public ApiResponse<TaskResponse> update(@Parameter(hidden = true) @AuthenticationPrincipal LoginUser loginUser,
                                            @PathVariable Long id,
                                            @Valid @RequestBody TaskUpdateRequest request) {
        return ApiResponse.ok(taskService.update(requireUserId(loginUser), id, request));
    }

    @Operation(summary = "删除任务")
    @DeleteMapping("/{id}")
    public ApiResponse<Void> delete(@Parameter(hidden = true) @AuthenticationPrincipal LoginUser loginUser,
                                    @PathVariable Long id) {
        taskService.delete(requireUserId(loginUser), id);
        return ApiResponse.ok();
    }

    private Long requireUserId(LoginUser loginUser) {
        if (loginUser == null) {
            throw new BusinessException(ErrorCode.UNAUTHORIZED);
        }
        return loginUser.getUserId();
    }
}
