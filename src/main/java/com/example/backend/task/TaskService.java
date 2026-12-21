package com.example.backend.task;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.backend.common.BusinessException;
import com.example.backend.common.ErrorCode;
import com.example.backend.common.PageResponse;
import com.example.backend.task.dto.TaskCreateRequest;
import com.example.backend.task.dto.TaskResponse;
import com.example.backend.task.dto.TaskUpdateRequest;

/**
 * 任务业务逻辑。
 *
 * 所有方法都要求传入当前登录用户的 userId：
 * 查询、更新、删除时用 (taskId, userId) 一起查，查不到统一返回 404，
 * 避免泄露“这条任务属于别人”。
 */
@Service
public class TaskService {

    private final TaskRepository taskRepository;

    public TaskService(TaskRepository taskRepository) {
        this.taskRepository = taskRepository;
    }

    @Transactional
    public TaskResponse create(Long userId, TaskCreateRequest request) {
        Task task = new Task();
        task.setUserId(userId);
        task.setTitle(request.getTitle().trim());
        task.setDescription(request.getDescription());
        if (request.getStatus() != null) {
            task.setStatus(request.getStatus());
        }
        if (request.getPriority() != null) {
            task.setPriority(request.getPriority());
        }
        task.setDueDate(request.getDueDate());

        Task saved = taskRepository.saveAndFlush(task);
        return TaskResponse.from(saved);
    }

    @Transactional(readOnly = true)
    public PageResponse<TaskResponse> search(Long userId, int page, int size,
                                             TaskStatus status, TaskPriority priority,
                                             String keyword, String sortBy, String sortDir) {
        if (page < 0) {
            throw new BusinessException(ErrorCode.VALIDATION_ERROR, "page 不能小于 0");
        }
        if (size < 1 || size > 100) {
            throw new BusinessException(ErrorCode.VALIDATION_ERROR, "size 需在 1-100 之间");
        }

        String normalizedSortBy = (sortBy == null || sortBy.isBlank()) ? "createdAt" : sortBy;
        if (!TaskSpecifications.isSortable(normalizedSortBy)) {
            throw new BusinessException(ErrorCode.VALIDATION_ERROR,
                    "sortBy 只支持 createdAt、updatedAt、dueDate、title、priority");
        }

        Sort.Direction direction;
        if (sortDir == null || sortDir.isBlank() || "desc".equalsIgnoreCase(sortDir)) {
            direction = Sort.Direction.DESC;
        } else if ("asc".equalsIgnoreCase(sortDir)) {
            direction = Sort.Direction.ASC;
        } else {
            throw new BusinessException(ErrorCode.VALIDATION_ERROR, "sortDir 只支持 asc 或 desc");
        }

        Specification<Task> spec = TaskSpecifications
                .filter(userId, status, priority, keyword)
                .and(TaskSpecifications.orderedBy(normalizedSortBy, direction));

        Page<Task> result = taskRepository.findAll(spec, PageRequest.of(page, size));
        return PageResponse.from(result.map(TaskResponse::from));
    }

    @Transactional(readOnly = true)
    public TaskResponse get(Long userId, Long taskId) {
        return TaskResponse.from(findOwnedTask(userId, taskId));
    }

    @Transactional
    public TaskResponse update(Long userId, Long taskId, TaskUpdateRequest request) {
        Task task = findOwnedTask(userId, taskId);

        if (request.getTitle() != null) {
            if (request.getTitle().isBlank()) {
                throw new BusinessException(ErrorCode.VALIDATION_ERROR, "标题不能为空");
            }
            task.setTitle(request.getTitle().trim());
        }
        if (request.getDescription() != null) {
            task.setDescription(request.getDescription());
        }
        if (request.getStatus() != null) {
            task.setStatus(request.getStatus());
        }
        if (request.getPriority() != null) {
            task.setPriority(request.getPriority());
        }
        if (request.getDueDate() != null) {
            task.setDueDate(request.getDueDate());
        }

        Task saved = taskRepository.saveAndFlush(task);
        return TaskResponse.from(saved);
    }

    @Transactional
    public void delete(Long userId, Long taskId) {
        Task task = findOwnedTask(userId, taskId);
        taskRepository.delete(task);
        taskRepository.flush();
    }

    private Task findOwnedTask(Long userId, Long taskId) {
        return taskRepository.findByIdAndUserId(taskId, userId)
                .orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND, "任务不存在"));
    }
}
