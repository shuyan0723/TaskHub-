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
 * 普通用户的查询、更新、删除都会带上 userId 做归属校验：
 * 查不到统一返回 404，避免泄露“这条任务属于别人”。
 * 管理员使用带 Admin 后缀的方法，可以查看和删除所有人的任务。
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
        return searchInternal(
                TaskSpecifications.filter(userId, status, priority, keyword),
                page, size, sortBy, sortDir
        );
    }

    /** 管理员查询所有人的任务；userId 为空时查全部用户 */
    @Transactional(readOnly = true)
    public PageResponse<TaskResponse> searchForAdmin(Long userId, int page, int size,
                                                     TaskStatus status, TaskPriority priority,
                                                     String keyword, String sortBy, String sortDir) {
        return searchInternal(
                TaskSpecifications.filterForAdmin(userId, status, priority, keyword),
                page, size, sortBy, sortDir
        );
    }

    private PageResponse<TaskResponse> searchInternal(Specification<Task> filter, int page, int size,
                                                      String sortBy, String sortDir) {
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

        Specification<Task> spec = filter.and(TaskSpecifications.orderedBy(normalizedSortBy, direction));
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

    /** 管理员删除任意任务（不校验归属） */
    @Transactional
    public void deleteByAdmin(Long taskId) {
        Task task = taskRepository.findById(taskId)
                .orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND, "任务不存在"));
        taskRepository.delete(task);
        taskRepository.flush();
    }

    private Task findOwnedTask(Long userId, Long taskId) {
        return taskRepository.findByIdAndUserId(taskId, userId)
                .orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND, "任务不存在"));
    }
}
