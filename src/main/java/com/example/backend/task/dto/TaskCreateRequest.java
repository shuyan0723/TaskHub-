package com.example.backend.task.dto;

import java.time.Instant;

import com.example.backend.task.TaskPriority;
import com.example.backend.task.TaskStatus;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/**
 * 创建任务的请求体。status / priority 不传时分别默认 TODO / MEDIUM。
 * dueDate 使用 ISO-8601 格式，例如 "2026-12-31T10:00:00Z"。
 */
public class TaskCreateRequest {

    @NotBlank(message = "标题不能为空")
    @Size(max = 200, message = "标题长度不能超过 200")
    private String title;

    @Size(max = 5000, message = "描述长度不能超过 5000")
    private String description;

    private TaskStatus status;

    private TaskPriority priority;

    private Instant dueDate;

    public String getTitle() {
        return title;
    }

    public void setTitle(String title) {
        this.title = title;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public TaskStatus getStatus() {
        return status;
    }

    public void setStatus(TaskStatus status) {
        this.status = status;
    }

    public TaskPriority getPriority() {
        return priority;
    }

    public void setPriority(TaskPriority priority) {
        this.priority = priority;
    }

    public Instant getDueDate() {
        return dueDate;
    }

    public void setDueDate(Instant dueDate) {
        this.dueDate = dueDate;
    }
}
