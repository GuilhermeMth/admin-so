import { Injectable, NotFoundException } from '@nestjs/common';
import { CreateTodoDto } from './dto/create-todo.dto.js';
import { UpdateTodoDto } from './dto/update-todo.dto.js';
import { Todo } from './entities/todo.entity.js';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

@Injectable()
export class TodoService {
  constructor(@InjectRepository(Todo) private readonly todoRepo: Repository<Todo>) {}

  create(createTodoDto: CreateTodoDto): Promise<Todo> {
    const todo = this.todoRepo.create(createTodoDto);
    return this.todoRepo.save(todo);
  }

  findAll(): Promise<Todo[]> {
    return this.todoRepo.find();
  }

  async findOne(id: string): Promise<Todo> {
    const todo = await this.todoRepo.findOneBy({ id });
    if (!todo) {
      throw new NotFoundException(`Todo with ID ${id} not found`);
    }
    return todo;
  }

  async update(id: string, updateTodoDto: UpdateTodoDto): Promise<Todo> {
    const todo = await this.todoRepo.findOneBy({ id });
    if (!todo) {
      throw new NotFoundException(`Todo with ID ${id} not found`);
    }

    Object.assign(todo, updateTodoDto);

    return this.todoRepo.save(todo);
  }

  async remove(id: string): Promise<{ message: string }> {
    const todo = await this.todoRepo.findOneBy({ id });
    if (!todo) {
      throw new NotFoundException(`Todo with ID ${id} not found`);
    }
    await this.todoRepo.remove(todo);

    return { message: `Todo with ID ${id} has been removed` };
  }
}
