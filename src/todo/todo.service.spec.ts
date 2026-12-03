import { NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { vi } from 'vitest';
import { Todo } from './entities/todo.entity.js';
import { TodoService } from './todo.service.js';

describe('TodoService', () => {
  let service: TodoService;

  const todoId = '11111111-1111-4111-8111-111111111111';
  const missingId = '22222222-2222-4222-8222-222222222222';

  const createMockTodo = (overrides: Partial<Todo> = {}): Todo => ({
    id: todoId,
    title: 'Test Todo',
    done: false,
    ...overrides,
  });

  const mockTodoRepository = {
    create: vi.fn((dto: { title: string }) => ({ ...dto })),
    save: vi.fn((todo: Partial<Todo>) =>
      Promise.resolve(createMockTodo(todo)),
    ),
    find: vi.fn(() => Promise.resolve([createMockTodo()])),
    findOneBy: vi.fn(
      ({ id }: { id: string }): Promise<Todo | null> =>
        Promise.resolve(createMockTodo({ id })),
    ),
    remove: vi.fn((todo: Todo) => Promise.resolve(todo)),
  };

  beforeEach(async () => {
    vi.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TodoService,
        { provide: getRepositoryToken(Todo), useValue: mockTodoRepository },
      ],
    }).compile();

    service = module.get<TodoService>(TodoService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('should create and save a new todo', async () => {
      const dto = { title: 'New Todo' };
      const result = await service.create(dto);

      expect(mockTodoRepository.create).toHaveBeenCalledWith(dto);
      expect(mockTodoRepository.save).toHaveBeenCalledWith(dto);
      expect(result).toEqual({ id: todoId, done: false, ...dto });
    });
  });

  describe('findAll', () => {
    it('should return an array of todos', async () => {
      const result = await service.findAll();

      expect(mockTodoRepository.find).toHaveBeenCalled();
      expect(result).toEqual([createMockTodo()]);
    });

    it('should return an empty array when no todos exist', async () => {
      mockTodoRepository.find.mockResolvedValueOnce([]);

      const result = await service.findAll();

      expect(result).toEqual([]);
    });
  });

  describe('findOne', () => {
    it('should return a todo by id', async () => {
      const result = await service.findOne(todoId);

      expect(mockTodoRepository.findOneBy).toHaveBeenCalledWith({ id: todoId });
      expect(result).toEqual(createMockTodo());
    });

    it('should throw NotFoundException if todo not found', async () => {
      mockTodoRepository.findOneBy.mockResolvedValueOnce(null);

      await expect(service.findOne(missingId)).rejects.toThrow(
        NotFoundException,
      );
      mockTodoRepository.findOneBy.mockResolvedValueOnce(null);
      await expect(service.findOne(missingId)).rejects.toThrow(
        `Todo with ID ${missingId} not found`,
      );
    });
  });

  describe('update', () => {
    it('should update title and save a todo', async () => {
      const dto = { title: 'Updated Todo' };
      const result = await service.update(todoId, dto);

      expect(mockTodoRepository.findOneBy).toHaveBeenCalledWith({ id: todoId });
      expect(mockTodoRepository.save).toHaveBeenCalledWith(createMockTodo(dto));
      expect(result).toEqual(createMockTodo(dto));
    });

    it('should update done status only', async () => {
      const dto = { done: true };
      const result = await service.update(todoId, dto);

      expect(mockTodoRepository.findOneBy).toHaveBeenCalledWith({ id: todoId });
      expect(mockTodoRepository.save).toHaveBeenCalledWith(
        createMockTodo({ done: true }),
      );
      expect(result).toEqual(createMockTodo({ done: true }));
    });

    it('should throw NotFoundException if todo not found', async () => {
      mockTodoRepository.findOneBy.mockResolvedValueOnce(null);

      await expect(
        service.update(missingId, { title: 'Updated Todo' }),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('remove', () => {
    it('should remove a todo and return confirmation message', async () => {
      const result = await service.remove(todoId);

      expect(mockTodoRepository.findOneBy).toHaveBeenCalledWith({ id: todoId });
      expect(mockTodoRepository.remove).toHaveBeenCalledWith(createMockTodo());
      expect(result).toEqual({
        message: `Todo with ID ${todoId} has been removed`,
      });
    });

    it('should throw NotFoundException if todo not found', async () => {
      mockTodoRepository.findOneBy.mockResolvedValueOnce(null);

      await expect(service.remove(missingId)).rejects.toThrow(
        NotFoundException,
      );
    });
  });
});
