import { Test, TestingModule } from '@nestjs/testing';
import { TodoService } from './todo.service.js';
import { vi } from 'vitest';
import { Todo } from './entities/todo.entity.js';
import { getRepositoryToken } from '@nestjs/typeorm';

describe('TodoService', () => {
  let service: TodoService;

  const mockTodo: Todo = {
    id: '1',
    title: 'Test Todo',
  } as Todo;

  const mockTodoRepository = {
    create: vi.fn((dto) => dto),
    save: vi.fn((todo) => Promise.resolve({ id: '1', ...todo })),
    find: vi.fn(() => Promise.resolve([mockTodo])),
    findOneBy: vi.fn(({ id }): Promise<Todo | null> => Promise.resolve({ ...mockTodo, id })),
    remove: vi.fn((todo) => Promise.resolve(todo)),
  };

  beforeEach(async () => {
    vi.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [TodoService, { provide: getRepositoryToken(Todo), useValue: mockTodoRepository }],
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
      expect(result).toEqual({ id: '1', ...dto });
    });
  });

  describe('findAll', () => {
    it('should return an array of todos', async () => {
      const result = await service.findAll();

      expect(mockTodoRepository.find).toHaveBeenCalled();
      expect(result).toEqual([mockTodo]);
    });
  });

  describe('findOne', () => {
    it('should return a todo by id', async () => {
      const result = await service.findOne('1');

      expect(mockTodoRepository.findOneBy).toHaveBeenCalledWith({ id: '1' });
      expect(result).toEqual(mockTodo);
    });

    it('should throw NotFoundException if todo not found', async () => {
      mockTodoRepository.findOneBy.mockResolvedValueOnce(null);
      
      await expect(service.findOne('2')).rejects.toThrow(`Todo with ID 2 not found`);
    });
  });

  describe('update', () => {
    it('should update and save a todo', async () => {
      const dto = { title: 'Updated Todo' };
      const result = await service.update('1', dto);

      expect(mockTodoRepository.findOneBy).toHaveBeenCalledWith({ id: '1' });
      expect(mockTodoRepository.save).toHaveBeenCalledWith({ ...mockTodo, ...dto });
      expect(result).toEqual({ ...mockTodo, ...dto });
    });

    it('should throw NotFoundException if todo not found', async () => {
      mockTodoRepository.findOneBy.mockResolvedValueOnce(null);
      await expect(service.update('2', { title: 'Updated Todo' })).rejects.toThrow(`Todo with ID 2 not found`);
    });
  });

  describe('remove', () => {
    it('should remove a todo', async () => {
      await service.remove('1');

      expect(mockTodoRepository.findOneBy).toHaveBeenCalledWith({ id: '1' });
      expect(mockTodoRepository.remove).toHaveBeenCalledWith(mockTodo);
    });

    it('should throw NotFoundException if todo not found', async () => {
      mockTodoRepository.findOneBy.mockResolvedValueOnce(null);
      await expect(service.remove('2')).rejects.toThrow(`Todo with ID 2 not found`);
    });
  });
});
