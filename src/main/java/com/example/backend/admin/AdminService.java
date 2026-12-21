package com.example.backend.admin;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.backend.common.BusinessException;
import com.example.backend.common.ErrorCode;
import com.example.backend.common.PageResponse;
import com.example.backend.task.TaskPriority;
import com.example.backend.task.TaskService;
import com.example.backend.task.TaskStatus;
import com.example.backend.task.dto.TaskResponse;
import com.example.backend.user.User;
import com.example.backend.user.UserRepository;
import com.example.backend.user.UserRole;
import com.example.backend.user.dto.UserResponse;

/**
 * 管理员专用业务逻辑。
 */
@Service
public class AdminService {

    private final UserRepository userRepository;
    private final TaskService taskService;

    public AdminService(UserRepository userRepository, TaskService taskService) {
        this.userRepository = userRepository;
        this.taskService = taskService;
    }

    @Transactional(readOnly = true)
    public PageResponse<UserResponse> listUsers(int page, int size, String keyword) {
        validatePagination(page, size);
        PageRequest pageRequest = PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt"));
        String normalizedKeyword = keyword == null ? "" : keyword.trim();

        Page<User> users = normalizedKeyword.isEmpty()
                ? userRepository.findAll(pageRequest)
                : userRepository.findByUsernameContainingIgnoreCaseOrEmailContainingIgnoreCase(
                        normalizedKeyword, normalizedKeyword, pageRequest);
        return PageResponse.from(users.map(UserResponse::from));
    }

    @Transactional
    public UserResponse updateRole(Long currentUserId, Long targetUserId, UserRole role) {
        if (role == null) {
            throw new BusinessException(ErrorCode.VALIDATION_ERROR, "角色不能为空");
        }
        if (targetUserId.equals(currentUserId) && role != UserRole.ADMIN) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "不能取消自己的管理员角色");
        }

        User user = userRepository.findById(targetUserId)
                .orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND, "用户不存在"));
        user.setRole(role);
        User saved = userRepository.saveAndFlush(user);
        return UserResponse.from(saved);
    }

    @Transactional(readOnly = true)
    public PageResponse<TaskResponse> listTasks(Long userId, int page, int size,
                                                TaskStatus status, TaskPriority priority,
                                                String keyword, String sortBy, String sortDir) {
        return taskService.searchForAdmin(userId, page, size, status, priority, keyword, sortBy, sortDir);
    }

    @Transactional
    public void deleteTask(Long taskId) {
        taskService.deleteByAdmin(taskId);
    }

    private void validatePagination(int page, int size) {
        if (page < 0) {
            throw new BusinessException(ErrorCode.VALIDATION_ERROR, "page 不能小于 0");
        }
        if (size < 1 || size > 100) {
            throw new BusinessException(ErrorCode.VALIDATION_ERROR, "size 需在 1-100 之间");
        }
    }
}
