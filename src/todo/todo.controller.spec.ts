import { Test, TestingModule } from '@nestjs/testing';
import { TodoController } from './todo.controller.js';
import { TodoService } from './todo.service.js';
import { Todo } from './entities/todo.entity.js';
import { vi } from 'vitest';

describe('TodoController', () => {
  let controller: TodoController;

  const mockTodo: Todo = {
    id: '1',
    title: 'Test Todo',
  } as Todo;

  const mockTodoService = {
    create: vi.fn((dto) => Promise.resolve({ id: '1', ...dto })),
    findAll: vi.fn(() => Promise.resolve([mockTodo])),
    findOne: vi.fn((id: string) => Promise.resolve({ ...mockTodo, id })),
    update: vi.fn((id: string, dto) => Promise.resolve({ ...mockTodo, id, ...dto })),
    remove: vi.fn(() => Promise.resolve(undefined)),
  };

  beforeEach(async () => {
    vi.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      controllers: [TodoController],
      providers: [TodoService, { provide: TodoService, useValue: mockTodoService }],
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
      expect(result).toEqual({ id: '1', ...dto });
    });
  });

  describe('findAll', () => {
    it('should return an array of todos', async () => {
      const result = await controller.findAll();

      expect(mockTodoService.findAll).toHaveBeenCalled();
      expect(result).toEqual([mockTodo]);
    });
  });

  describe('findOne', () => {
    it('should return a todo by id', async () => {
      const result = await controller.findOne('1');

      expect(mockTodoService.findOne).toHaveBeenCalledWith('1');
      expect(result).toEqual(mockTodo);
    });
  });

  describe('update', () => {
    it('should update a todo by id', async () => {
      const dto = { title: 'Updated Todo' };
      const result = await controller.update('1', dto);

      expect(mockTodoService.update).toHaveBeenCalledWith('1', dto);
      expect(result).toEqual({ id: '1', title: 'Updated Todo' });
    });
  });

  describe('remove', () => {
    it('should remove a todo by id', async () => {
      const result = await controller.remove('1');

      expect(mockTodoService.remove).toHaveBeenCalledWith('1');
      expect(result).toBeUndefined();
    });
  });
});
