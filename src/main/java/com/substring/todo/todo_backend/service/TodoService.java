package com.substring.todo.todo_backend.service;

import com.substring.todo.todo_backend.model.Todo;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.concurrent.atomic.AtomicLong;

@Service
public class TodoService {

    private final List<Todo> todos = new CopyOnWriteArrayList<>();
    private final AtomicLong idGenerator = new AtomicLong();

    public TodoService() {
        create(new Todo(null, "Learn Spring Boot", "Go through the basics of Spring Boot", true));
        create(new Todo(null, "Build Todo API", "Create CRUD endpoints for todos", false));
        create(new Todo(null, "Write tests", "Add unit and integration tests", false));
        create(new Todo(null, "Buy groceries", "Milk, eggs, bread, vegetables", false));
        create(new Todo(null, "Setup CI/CD", "Configure pipeline for the todo backend", false));
    }

    public List<Todo> getAll() {
        return new ArrayList<>(todos);
    }

    public Optional<Todo> getById(Long id) {
        return todos.stream().filter(t -> t.getId().equals(id)).findFirst();
    }

    public Todo create(Todo todo) {
        todo.setId(idGenerator.incrementAndGet());
        todos.add(todo);
        return todo;
    }

    public Optional<Todo> update(Long id, Todo updated) {
        return getById(id).map(existing -> {
            existing.setTitle(updated.getTitle());
            existing.setDescription(updated.getDescription());
            existing.setCompleted(updated.isCompleted());
            return existing;
        });
    }

    public boolean delete(Long id) {
        return todos.removeIf(t -> t.getId().equals(id));
    }
}
