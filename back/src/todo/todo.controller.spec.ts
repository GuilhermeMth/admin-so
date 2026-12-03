import { NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { vi } from 'vitest';
import { Todo } from './entities/todo.entity.js';
import { TodoController } from './todo.controller.js';
import { TodoService } from './todo.service.js';

describe('TodoController', () => {
  let controller: TodoController;

  const todoId = '11111111-1111-4111-8111-111111111111';
  const createMockTodo = (overrides: Partial<Todo> = {}): Todo => ({
    id: todoId,
    title: 'Test Todo',
    done: false,
    ...overrides,
  });

  const mockTodoService = {
    create: vi.fn((dto: { title: string }) =>
      Promise.resolve(createMockTodo(dto)),
    ),
    findAll: vi.fn(() => Promise.resolve([createMockTodo()])),
    findOne: vi.fn((id: string) => Promise.resolve(createMockTodo({ id }))),
    update: vi.fn((id: string, dto: { title?: string; done?: boolean }) =>
      Promise.resolve(createMockTodo({ id, ...dto })),
    ),
    remove: vi.fn((id: string) =>
      Promise.resolve({ message: `Todo with ID ${id} has been removed` }),
    ),
  };

  beforeEach(async () => {
    vi.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      controllers: [TodoController],
      providers: [{ provide: TodoService, useValue: mockTodoService }],
    }).compile();

    controller = module.get<TodoController>(TodoController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('create', () => {
    it('should create a new todo', async () => {
      const dto = { title: 'New Todo' };
      const result = await controller.create(dto);

      expect(mockTodoService.create).toHaveBeenCalledWith(dto);
      expect(result).toEqual({ id: todoId, done: false, ...dto });
    });
  });

  describe('findAll', () => {
    it('should return an array of todos', async () => {
      const result = await controller.findAll();

      expect(mockTodoService.findAll).toHaveBeenCalled();
      expect(result).toEqual([createMockTodo()]);
    });
  });

  describe('findOne', () => {
    it('should return a todo by id', async () => {
      const result = await controller.findOne(todoId);

      expect(mockTodoService.findOne).toHaveBeenCalledWith(todoId);
      expect(result).toEqual(createMockTodo());
    });

    it('should propagate NotFoundException when todo does not exist', async () => {
      mockTodoService.findOne.mockRejectedValueOnce(
        new NotFoundException(`Todo with ID ${todoId} not found`),
      );

      await expect(controller.findOne(todoId)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('update', () => {
    it('should update a todo by id', async () => {
      const dto = { title: 'Updated Todo', done: true };
      const result = await controller.update(todoId, dto);

      expect(mockTodoService.update).toHaveBeenCalledWith(todoId, dto);
      expect(result).toEqual({ id: todoId, title: 'Updated Todo', done: true });
    });

    it('should propagate NotFoundException when updating non-existent todo', async () => {
      mockTodoService.update.mockRejectedValueOnce(
        new NotFoundException(`Todo with ID ${todoId} not found`),
      );

      await expect(
        controller.update(todoId, { done: true }),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('remove', () => {
    it('should remove a todo by id and return confirmation message', async () => {
      const result = await controller.remove(todoId);

      expect(mockTodoService.remove).toHaveBeenCalledWith(todoId);
      expect(result).toEqual({
        message: `Todo with ID ${todoId} has been removed`,
      });
    });

    it('should propagate NotFoundException when removing non-existent todo', async () => {
      mockTodoService.remove.mockRejectedValueOnce(
        new NotFoundException(`Todo with ID ${todoId} not found`),
      );

      await expect(controller.remove(todoId)).rejects.toThrow(
        NotFoundException,
      );
    });
  });
});
