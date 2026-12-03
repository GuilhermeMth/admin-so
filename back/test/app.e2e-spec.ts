import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from './../src/app.module.js';

describe('API (e2e)', () => {
  let app: INestApplication<App>;
  let createTodoId: string;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
    .compile();

    app = moduleFixture.createNestApplication();

    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      })
    );

    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('/ (GET)', () => {
    return request(app.getHttpServer())
      .get('/')
      .expect(200)
      .expect('Hello World!');
  });

  describe('GET /health', () => {
    it('should return the health status of the application', () => {
      return request(app.getHttpServer())
        .get('/health')
        .expect(200)
        .expect((res) => {
          expect(res.body).toHaveProperty('status', 'ok');
          expect(res.body).toHaveProperty('info');
          expect(res.body.info).toHaveProperty('database');
          expect(res.body.info.database).toHaveProperty('status', 'up');
        });
    });
  });

  describe('POST /todo', () => {
    it('should create a new todo', () => {
      const newTodo = { title: 'Test Todo' };
      return request(app.getHttpServer())
        .post('/todo')
        .send(newTodo)
        .expect(201)
        .expect((res) => {
          expect(res.body).toHaveProperty('id');
          expect(res.body).toHaveProperty('title', newTodo.title);
          createTodoId = res.body.id;
        });
    });
  });

  describe('GET /todo', () => {
    it('should return an array of todos', () => {
      return request(app.getHttpServer())
        .get('/todo')
        .expect(200)
        .expect((res) => {
          expect(Array.isArray(res.body)).toBe(true);
          expect(res.body.length).toBeGreaterThan(0);
        });
    });
  });

  describe('GET /todo/:id', () => {
    it('should return a todo by id', () => {
      return request(app.getHttpServer())
        .get(`/todo/${createTodoId}`)
        .expect(200)
        .expect((res) => {
          expect(res.body).toHaveProperty('id', createTodoId);
          expect(res.body).toHaveProperty('title');
        });
    });
  });

  describe('PATCH /todo/:id', () => {
    it('should update a todo by id', () => {
      const updatedTodo = { title: 'Updated Test Todo' };
      return request(app.getHttpServer())
        .patch(`/todo/${createTodoId}`)
        .send(updatedTodo)
        .expect(200)
        .expect((res) => {
          expect(res.body).toHaveProperty('id', createTodoId);
          expect(res.body).toHaveProperty('title', updatedTodo.title);
        });
    });
  });

  describe('DELETE /todo/:id', () => {
    it('should delete a todo by id', () => {
      return request(app.getHttpServer())
        .delete(`/todo/${createTodoId}`)
        .expect(200)
        .expect((res) => {
          expect(res.body).toHaveProperty('message', `Todo with ID ${createTodoId} has been removed`);
        });
    });
  });
});
