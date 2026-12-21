package com.example.backend.task.dto;

import java.time.Instant;

import com.example.backend.task.TaskPriority;
import com.example.backend.task.TaskStatus;

import jakarta.validation.constraints.Size;

/**
 * 更新任务的请求体（PATCH 语义）：只更新传入的字段，未传的字段保持不变。
 */
public class TaskUpdateRequest {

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
