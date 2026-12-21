package com.example.backend.task;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentMatchers;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;

import com.example.backend.common.BusinessException;
import com.example.backend.common.ErrorCode;
import com.example.backend.common.PageResponse;
import com.example.backend.task.dto.TaskCreateRequest;
import com.example.backend.task.dto.TaskResponse;
import com.example.backend.task.dto.TaskUpdateRequest;

@ExtendWith(MockitoExtension.class)
class TaskServiceTest {

    @Mock
    private TaskRepository taskRepository;

    @InjectMocks
    private TaskService taskService;

    @Test
    void createShouldApplyDefaultsAndTrimTitle() {
        TaskCreateRequest request = new TaskCreateRequest();
        request.setTitle("  write report  ");
        request.setDescription("progress notes");
        when(taskRepository.saveAndFlush(any(Task.class))).thenAnswer(invocation -> {
            Task task = invocation.getArgument(0);
            task.setId(10L);
            return task;
        });

        TaskResponse response = taskService.create(1L, request);

        assertThat(response.getId()).isEqualTo(10L);
        assertThat(response.getUserId()).isEqualTo(1L);
        assertThat(response.getTitle()).isEqualTo("write report");
        assertThat(response.getDescription()).isEqualTo("progress notes");
        assertThat(response.getStatus()).isEqualTo(TaskStatus.TODO);
        assertThat(response.getPriority()).isEqualTo(TaskPriority.MEDIUM);
    }

    @Test
    void createShouldUseProvidedFields() {
        Instant dueDate = Instant.parse("2026-12-31T10:00:00Z");
        TaskCreateRequest request = new TaskCreateRequest();
        request.setTitle("ship release");
        request.setStatus(TaskStatus.IN_PROGRESS);
        request.setPriority(TaskPriority.HIGH);
        request.setDueDate(dueDate);
        when(taskRepository.saveAndFlush(any(Task.class))).thenAnswer(invocation -> invocation.getArgument(0));

        TaskResponse response = taskService.create(7L, request);

        assertThat(response.getUserId()).isEqualTo(7L);
        assertThat(response.getStatus()).isEqualTo(TaskStatus.IN_PROGRESS);
        assertThat(response.getPriority()).isEqualTo(TaskPriority.HIGH);
        assertThat(response.getDueDate()).isEqualTo(dueDate);
    }

    @Test
    void getShouldReturnNotFoundWhenTaskDoesNotBelongToUser() {
        when(taskRepository.findByIdAndUserId(99L, 1L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> taskService.get(1L, 99L))
                .isInstanceOfSatisfying(BusinessException.class, ex -> {
                    assertThat(ex.getErrorCode()).isEqualTo(ErrorCode.NOT_FOUND);
                    assertThat(ex.getMessage()).isEqualTo("任务不存在");
                });
    }

    @Test
    void updateShouldOnlyChangeProvidedFields() {
        Task task = task(5L, 1L, "old title");
        task.setDescription("old description");
        when(taskRepository.findByIdAndUserId(5L, 1L)).thenReturn(Optional.of(task));
        when(taskRepository.saveAndFlush(task)).thenReturn(task);

        TaskUpdateRequest request = new TaskUpdateRequest();
        request.setStatus(TaskStatus.DONE);
        request.setPriority(TaskPriority.LOW);

        TaskResponse response = taskService.update(1L, 5L, request);

        assertThat(response.getTitle()).isEqualTo("old title");
        assertThat(response.getDescription()).isEqualTo("old description");
        assertThat(response.getStatus()).isEqualTo(TaskStatus.DONE);
        assertThat(response.getPriority()).isEqualTo(TaskPriority.LOW);
        verify(taskRepository).saveAndFlush(task);
    }

    @Test
    void updateShouldRejectBlankTitle() {
        Task task = task(5L, 1L, "old title");
        when(taskRepository.findByIdAndUserId(5L, 1L)).thenReturn(Optional.of(task));

        TaskUpdateRequest request = new TaskUpdateRequest();
        request.setTitle("   ");

        assertThatThrownBy(() -> taskService.update(1L, 5L, request))
                .isInstanceOfSatisfying(BusinessException.class, ex -> {
                    assertThat(ex.getErrorCode()).isEqualTo(ErrorCode.VALIDATION_ERROR);
                    assertThat(ex.getMessage()).isEqualTo("标题不能为空");
                });

        verify(taskRepository, never()).saveAndFlush(any(Task.class));
    }

    @Test
    void deleteShouldRemoveOwnedTask() {
        Task task = task(5L, 1L, "delete me");
        when(taskRepository.findByIdAndUserId(5L, 1L)).thenReturn(Optional.of(task));

        taskService.delete(1L, 5L);

        verify(taskRepository).delete(task);
        verify(taskRepository).flush();
    }

    @Test
    void deleteShouldRejectTaskOwnedByAnotherUser() {
        when(taskRepository.findByIdAndUserId(5L, 1L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> taskService.delete(1L, 5L))
                .isInstanceOfSatisfying(BusinessException.class, ex -> {
                    assertThat(ex.getErrorCode()).isEqualTo(ErrorCode.NOT_FOUND);
                });

        verify(taskRepository, never()).delete(any(Task.class));
    }

    @Test
    void searchShouldRejectInvalidPaginationAndSorting() {
        assertValidationError(() -> taskService.search(1L, -1, 10, null, null, null, "createdAt", "desc"),
                "page 不能小于 0");
        assertValidationError(() -> taskService.search(1L, 0, 0, null, null, null, "createdAt", "desc"),
                "size 需在 1-100 之间");
        assertValidationError(() -> taskService.search(1L, 0, 101, null, null, null, "createdAt", "desc"),
                "size 需在 1-100 之间");
        assertValidationError(() -> taskService.search(1L, 0, 10, null, null, null, "unknown", "desc"),
                "sortBy 只支持 createdAt、updatedAt、dueDate、title、priority");
        assertValidationError(() -> taskService.search(1L, 0, 10, null, null, null, "createdAt", "sideways"),
                "sortDir 只支持 asc 或 desc");
    }

    @Test
    void searchShouldReturnPageResponse() {
        Task task = task(3L, 2L, "listed task");
        Page<Task> page = new PageImpl<>(List.of(task), PageRequest.of(0, 10), 1);
        when(taskRepository.findAll(
                ArgumentMatchers.<Specification<Task>>any(),
                ArgumentMatchers.<Pageable>any())).thenReturn(page);

        PageResponse<TaskResponse> response = taskService.search(
                2L, 0, 10, null, null, null, "createdAt", "desc");

        assertThat(response.getContent()).hasSize(1);
        assertThat(response.getContent().get(0).getTitle()).isEqualTo("listed task");
        assertThat(response.getPage()).isZero();
        assertThat(response.getSize()).isEqualTo(10);
        assertThat(response.getTotalElements()).isEqualTo(1);
        assertThat(response.getTotalPages()).isEqualTo(1);
    }

    private void assertValidationError(Runnable action, String expectedMessage) {
        assertThatThrownBy(action::run)
                .isInstanceOfSatisfying(BusinessException.class, ex -> {
                    assertThat(ex.getErrorCode()).isEqualTo(ErrorCode.VALIDATION_ERROR);
                    assertThat(ex.getMessage()).isEqualTo(expectedMessage);
                });
    }

    private Task task(Long id, Long userId, String title) {
        Task task = new Task();
        task.setId(id);
        task.setUserId(userId);
        task.setTitle(title);
        task.setStatus(TaskStatus.TODO);
        task.setPriority(TaskPriority.MEDIUM);
        return task;
    }
}
