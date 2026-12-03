import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { DataSource } from 'typeorm';
import { AppModule } from './../src/app.module.js';
import { createInMemoryPostgresDataSource } from './helpers/test-database.helper.js';

const NON_EXISTENT_UUID = '00000000-0000-4000-8000-000000000000';
const INVALID_UUID = 'not-a-valid-uuid';

describe('API (e2e)', () => {
  let app: INestApplication<App>;
  let dataSource: DataSource;

  beforeAll(async () => {
    const moduleBuilder = Test.createTestingModule({
      imports: [AppModule],
    });

    if (process.env.USE_REAL_POSTGRES !== 'true') {
      const inMemoryDataSource = await createInMemoryPostgresDataSource();
      moduleBuilder.overrideProvider(DataSource).useValue(inMemoryDataSource);
    }

    const moduleFixture: TestingModule = await moduleBuilder.compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );

    await app.init();
    dataSource = moduleFixture.get(DataSource);
  });

  beforeEach(async () => {
    await dataSource.query('DELETE FROM todos');
  });

  afterAll(async () => {
    if (app) {
      await app.close();
    }
  });

  describe('GET /', () => {
    it('should return Hello World!', () => {
      return request(app.getHttpServer())
        .get('/')
        .expect(200)
        .expect('Hello World!');
    });
  });

  describe('GET /health', () => {
    it('should return the health status of the application and database', () => {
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
    it('should create a new todo with default done=false and a UUID id', () => {
      return request(app.getHttpServer())
        .post('/todo')
        .send({ title: 'Test Todo' })
        .expect(201)
        .expect((res) => {
          expect(res.body.id).toMatch(
            /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
          );
          expect(res.body.title).toBe('Test Todo');
          expect(res.body.done).toBe(false);
        });
    });

    it('should reject empty title with 400', () => {
      return request(app.getHttpServer())
        .post('/todo')
        .send({ title: '' })
        .expect(400);
    });

    it('should reject missing title with 400', () => {
      return request(app.getHttpServer())
        .post('/todo')
        .send({})
        .expect(400);
    });

    it('should reject non-string title with 400', () => {
      return request(app.getHttpServer())
        .post('/todo')
        .send({ title: 12345 })
        .expect(400);
    });

    it('should reject unknown properties with 400 (forbidNonWhitelisted)', () => {
      return request(app.getHttpServer())
        .post('/todo')
        .send({ title: 'Valid', extraField: 'not allowed' })
        .expect(400);
    });
  });

  describe('GET /todo', () => {
    it('should return an empty array when no todos exist', () => {
      return request(app.getHttpServer())
        .get('/todo')
        .expect(200)
        .expect([]);
    });

    it('should return all created todos', async () => {
      await request(app.getHttpServer())
        .post('/todo')
        .send({ title: 'First Todo' })
        .expect(201);
      await request(app.getHttpServer())
        .post('/todo')
        .send({ title: 'Second Todo' })
        .expect(201);

      const res = await request(app.getHttpServer()).get('/todo').expect(200);
      expect(Array.isArray(res.body)).toBe(true);
      expect(res.body).toHaveLength(2);
      expect(res.body.map((t: { title: string }) => t.title)).toEqual(
        expect.arrayContaining(['First Todo', 'Second Todo']),
      );
    });
  });

  describe('GET /todo/:id', () => {
    it('should return a todo by id', async () => {
      const created = await request(app.getHttpServer())
        .post('/todo')
        .send({ title: 'Find Me' })
        .expect(201);

      return request(app.getHttpServer())
        .get(`/todo/${created.body.id}`)
        .expect(200)
        .expect((res) => {
          expect(res.body).toEqual(created.body);
        });
    });

    it('should return 404 when todo does not exist', () => {
      return request(app.getHttpServer())
        .get(`/todo/${NON_EXISTENT_UUID}`)
        .expect(404)
        .expect((res) => {
          expect(res.body.message).toContain(NON_EXISTENT_UUID);
        });
    });

    it('should return 400 when id is not a valid UUID', () => {
      return request(app.getHttpServer())
        .get(`/todo/${INVALID_UUID}`)
        .expect(400);
    });
  });

  describe('PATCH /todo/:id', () => {
    it('should update title and done status of an existing todo', async () => {
      const created = await request(app.getHttpServer())
        .post('/todo')
        .send({ title: 'Initial Title' })
        .expect(201);

      await request(app.getHttpServer())
        .patch(`/todo/${created.body.id}`)
        .send({ title: 'Updated Title', done: true })
        .expect(200)
        .expect((res) => {
          expect(res.body).toEqual({
            id: created.body.id,
            title: 'Updated Title',
            done: true,
          });
        });

      await request(app.getHttpServer())
        .get(`/todo/${created.body.id}`)
        .expect(200)
        .expect((res) => {
          expect(res.body.title).toBe('Updated Title');
          expect(res.body.done).toBe(true);
        });
    });

    it('should allow partial update of only done field', async () => {
      const created = await request(app.getHttpServer())
        .post('/todo')
        .send({ title: 'Keep Title' })
        .expect(201);

      return request(app.getHttpServer())
        .patch(`/todo/${created.body.id}`)
        .send({ done: true })
        .expect(200)
        .expect((res) => {
          expect(res.body.title).toBe('Keep Title');
          expect(res.body.done).toBe(true);
        });
    });

    it('should reject invalid done type with 400', async () => {
      const created = await request(app.getHttpServer())
        .post('/todo')
        .send({ title: 'Type Check' })
        .expect(201);

      return request(app.getHttpServer())
        .patch(`/todo/${created.body.id}`)
        .send({ done: 'yes' })
        .expect(400);
    });

    it('should reject unknown fields on update with 400', async () => {
      const created = await request(app.getHttpServer())
        .post('/todo')
        .send({ title: 'Whitelist Check' })
        .expect(201);

      return request(app.getHttpServer())
        .patch(`/todo/${created.body.id}`)
        .send({ unknown: true })
        .expect(400);
    });

    it('should return 404 when updating non-existent todo', () => {
      return request(app.getHttpServer())
        .patch(`/todo/${NON_EXISTENT_UUID}`)
        .send({ title: 'Nope' })
        .expect(404);
    });

    it('should return 400 when updating with invalid UUID', () => {
      return request(app.getHttpServer())
        .patch(`/todo/${INVALID_UUID}`)
        .send({ title: 'Nope' })
        .expect(400);
    });
  });

  describe('DELETE /todo/:id', () => {
    it('should delete an existing todo and return confirmation message', async () => {
      const created = await request(app.getHttpServer())
        .post('/todo')
        .send({ title: 'Delete Me' })
        .expect(201);

      await request(app.getHttpServer())
        .delete(`/todo/${created.body.id}`)
        .expect(200)
        .expect((res) => {
          expect(res.body).toEqual({
            message: `Todo with ID ${created.body.id} has been removed`,
          });
        });

      await request(app.getHttpServer())
        .get(`/todo/${created.body.id}`)
        .expect(404);
    });

    it('should return 404 when deleting non-existent todo', () => {
      return request(app.getHttpServer())
        .delete(`/todo/${NON_EXISTENT_UUID}`)
        .expect(404);
    });

    it('should return 400 when deleting with invalid UUID', () => {
      return request(app.getHttpServer())
        .delete(`/todo/${INVALID_UUID}`)
        .expect(400);
    });
  });
});
