package com.example.backend.web;

import java.util.Map;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.example.backend.common.ApiResponse;
import com.example.backend.task.TaskRepository;
import com.example.backend.user.UserRepository;

/**
 * 系统自检接口。
 *
 * /api/system/db 会真的执行 count 查询，用来验证：
 * Controller -> Repository -> HikariCP 连接池 -> PostgreSQL 这条链路是通的。
 */
@RestController
@RequestMapping("/api/system")
public class SystemController {

    private final UserRepository userRepository;
    private final TaskRepository taskRepository;

    public SystemController(UserRepository userRepository, TaskRepository taskRepository) {
        this.userRepository = userRepository;
        this.taskRepository = taskRepository;
    }

    @GetMapping("/db")
    public ApiResponse<Map<String, Object>> dbCheck() {
        return ApiResponse.ok(Map.of(
                "status", "ok",
                "users", userRepository.count(),
                "tasks", taskRepository.count()
        ));
    }
}
