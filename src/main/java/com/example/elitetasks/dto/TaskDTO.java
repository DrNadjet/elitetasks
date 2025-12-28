package com.example.elitetasks.dto;

public class TaskDTO {
    
    private Long id;
    private String title;
    private Boolean completed;
    private String deadlineISO;
    private Long createdAt;
    
    // Constructors
    public TaskDTO() {
    }
    
    public TaskDTO(Long id, String title, Boolean completed, String deadlineISO, Long createdAt) {
        this.id = id;
        this.title = title;
        this.completed = completed;
        this.deadlineISO = deadlineISO;
        this.createdAt = createdAt;
    }
    
    // Getters and Setters
    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getTitle() {
        return title;
    }

    public void setTitle(String title) {
        this.title = title;
    }

    public Boolean getCompleted() {
        return completed;
    }

    public void setCompleted(Boolean completed) {
        this.completed = completed;
    }

    public String getDeadlineISO() {
        return deadlineISO;
    }

    public void setDeadlineISO(String deadlineISO) {
        this.deadlineISO = deadlineISO;
    }

    public Long getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(Long createdAt) {
        this.createdAt = createdAt;
    }
}