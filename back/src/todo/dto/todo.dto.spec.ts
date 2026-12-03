import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { CreateTodoDto } from './create-todo.dto.js';
import { UpdateTodoDto } from './update-todo.dto.js';

describe('Todo DTOs', () => {
  describe('CreateTodoDto', () => {
    it('should validate a valid payload', async () => {
      const dto = plainToInstance(CreateTodoDto, { title: 'Buy groceries' });
      const errors = await validate(dto);
      expect(errors).toHaveLength(0);
    });

    it('should fail when title is empty', async () => {
      const dto = plainToInstance(CreateTodoDto, { title: '' });
      const errors = await validate(dto);
      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('title');
    });

    it('should fail when title is missing', async () => {
      const dto = plainToInstance(CreateTodoDto, {});
      const errors = await validate(dto);
      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('title');
    });

    it('should fail when title is not a string', async () => {
      const dto = plainToInstance(CreateTodoDto, { title: 123 });
      const errors = await validate(dto);
      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('title');
    });
  });

  describe('UpdateTodoDto', () => {
    it('should validate an empty payload since all fields are optional', async () => {
      const dto = plainToInstance(UpdateTodoDto, {});
      const errors = await validate(dto);
      expect(errors).toHaveLength(0);
    });

    it('should validate updating title and done', async () => {
      const dto = plainToInstance(UpdateTodoDto, {
        title: 'Updated',
        done: true,
      });
      const errors = await validate(dto);
      expect(errors).toHaveLength(0);
    });

    it('should validate updating only done', async () => {
      const dto = plainToInstance(UpdateTodoDto, { done: false });
      const errors = await validate(dto);
      expect(errors).toHaveLength(0);
    });

    it('should fail when done is not a boolean', async () => {
      const dto = plainToInstance(UpdateTodoDto, { done: 'true' });
      const errors = await validate(dto);
      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('done');
    });

    it('should fail when title is empty string', async () => {
      const dto = plainToInstance(UpdateTodoDto, { title: '' });
      const errors = await validate(dto);
      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('title');
    });
  });
});
