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
  const externalApiUrl = process.env.API_URL?.replace(/\/$/, '');
  let app: INestApplication<App> | undefined;
  let dataSource: DataSource | undefined;
  const createdIds: string[] = [];

  const client = () =>
    externalApiUrl ? request(externalApiUrl) : request(app!.getHttpServer());
  const endpoint = (path: string) => (externalApiUrl ? path : `/api${path}`);

  beforeAll(async () => {
    if (externalApiUrl) {
      return;
    }

    const moduleBuilder = Test.createTestingModule({
      imports: [AppModule],
    });

    if (process.env.USE_REAL_POSTGRES !== 'true') {
      const inMemoryDataSource = await createInMemoryPostgresDataSource();
      moduleBuilder.overrideProvider(DataSource).useValue(inMemoryDataSource);
    }

    const moduleFixture: TestingModule = await moduleBuilder.compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api');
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
    if (dataSource) {
      await dataSource.query('DELETE FROM todos');
    }
  });

  afterEach(async () => {
    if (externalApiUrl && createdIds.length > 0) {
      for (const id of createdIds.splice(0)) {
        await client().delete(endpoint(`/todo/${id}`));
      }
    } else {
      createdIds.length = 0;
    }
  });

  afterAll(async () => {
    if (app) {
      await app.close();
    }
  });

  describe('GET /api', () => {
    it('should return Hello World!', () => {
      return client()
        .get(endpoint('/'))
        .expect(200)
        .expect('Hello World!');
    });
  });

  describe('GET /api/health', () => {
    it('should return the health status of the application and database', () => {
      return client()
        .get(endpoint('/health'))
        .expect(200)
        .expect((res) => {
          expect(res.body).toHaveProperty('status', 'ok');
          expect(res.body).toHaveProperty('info');
          expect(res.body.info).toHaveProperty('database');
          expect(res.body.info.database).toHaveProperty('status', 'up');
        });
    });
  });

  describe('GET /api/metrics', () => {
    it('should return Prometheus metrics', () => {
      return client()
        .get(endpoint('/metrics'))
        .expect(200)
        .expect('Content-Type', /text\/plain/)
        .expect((res) => {
          expect(res.text).toContain('# HELP');
          expect(res.text).toContain('process_cpu_');
        });
    });
  });

  describe('POST /api/todo', () => {
    it('should create a new todo with default done=false and a UUID id', async () => {
      const res = await client()
        .post(endpoint('/todo'))
        .send({ title: 'Test Todo' })
        .expect(201);

      createdIds.push(res.body.id as string);
      expect(res.body.id).toMatch(
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
      );
      expect(res.body.title).toBe('Test Todo');
      expect(res.body.done).toBe(false);
    });

    it('should reject empty title with 400', () => {
      return client().post(endpoint('/todo')).send({ title: '' }).expect(400);
    });

    it('should reject missing title with 400', () => {
      return client().post(endpoint('/todo')).send({}).expect(400);
    });

    it('should reject non-string title with 400', () => {
      return client()
        .post(endpoint('/todo'))
        .send({ title: 12345 })
        .expect(400);
    });

    it('should reject unknown properties with 400 (forbidNonWhitelisted)', () => {
      return client()
        .post(endpoint('/todo'))
        .send({ title: 'Valid', extraField: 'not allowed' })
        .expect(400);
    });
  });

  describe('GET /api/todo', () => {
    it('should return an array of todos', async () => {
      const res = await client().get(endpoint('/todo')).expect(200);
      expect(Array.isArray(res.body)).toBe(true);
      if (!externalApiUrl) {
        expect(res.body).toEqual([]);
      }
    });

    it('should return created todos', async () => {
      const first = await client()
        .post(endpoint('/todo'))
        .send({ title: 'First Todo' })
        .expect(201);
      const second = await client()
        .post(endpoint('/todo'))
        .send({ title: 'Second Todo' })
        .expect(201);
      createdIds.push(first.body.id as string, second.body.id as string);

      const res = await client().get(endpoint('/todo')).expect(200);
      expect(Array.isArray(res.body)).toBe(true);
      expect(res.body.map((t: { title: string }) => t.title)).toEqual(
        expect.arrayContaining(['First Todo', 'Second Todo']),
      );
    });
  });

  describe('GET /api/todo/:id', () => {
    it('should return a todo by id', async () => {
      const created = await client()
        .post(endpoint('/todo'))
        .send({ title: 'Find Me' })
        .expect(201);
      createdIds.push(created.body.id as string);

      return client()
        .get(endpoint(`/todo/${created.body.id}`))
        .expect(200)
        .expect((res) => {
          expect(res.body).toEqual(created.body);
        });
    });

    it('should return 404 when todo does not exist', () => {
      return client()
        .get(endpoint(`/todo/${NON_EXISTENT_UUID}`))
        .expect(404)
        .expect((res) => {
          expect(res.body.message).toContain(NON_EXISTENT_UUID);
        });
    });

    it('should return 400 when id is not a valid UUID', () => {
      return client()
        .get(endpoint(`/todo/${INVALID_UUID}`))
        .expect(400);
    });
  });

  describe('PATCH /api/todo/:id', () => {
    it('should update title and done status of an existing todo', async () => {
      const created = await client()
        .post(endpoint('/todo'))
        .send({ title: 'Initial Title' })
        .expect(201);
      createdIds.push(created.body.id as string);

      await client()
        .patch(endpoint(`/todo/${created.body.id}`))
        .send({ title: 'Updated Title', done: true })
        .expect(200)
        .expect((res) => {
          expect(res.body).toEqual({
            id: created.body.id,
            title: 'Updated Title',
            done: true,
          });
        });

      await client()
        .get(endpoint(`/todo/${created.body.id}`))
        .expect(200)
        .expect((res) => {
          expect(res.body.title).toBe('Updated Title');
          expect(res.body.done).toBe(true);
        });
    });

    it('should allow partial update of only done field', async () => {
      const created = await client()
        .post(endpoint('/todo'))
        .send({ title: 'Keep Title' })
        .expect(201);
      createdIds.push(created.body.id as string);

      return client()
        .patch(endpoint(`/todo/${created.body.id}`))
        .send({ done: true })
        .expect(200)
        .expect((res) => {
          expect(res.body.title).toBe('Keep Title');
          expect(res.body.done).toBe(true);
        });
    });

    it('should reject invalid done type with 400', async () => {
      const created = await client()
        .post(endpoint('/todo'))
        .send({ title: 'Type Check' })
        .expect(201);
      createdIds.push(created.body.id as string);

      return client()
        .patch(endpoint(`/todo/${created.body.id}`))
        .send({ done: 'yes' })
        .expect(400);
    });

    it('should reject unknown fields on update with 400', async () => {
      const created = await client()
        .post(endpoint('/todo'))
        .send({ title: 'Whitelist Check' })
        .expect(201);
      createdIds.push(created.body.id as string);

      return client()
        .patch(endpoint(`/todo/${created.body.id}`))
        .send({ unknown: true })
        .expect(400);
    });

    it('should return 404 when updating non-existent todo', () => {
      return client()
        .patch(endpoint(`/todo/${NON_EXISTENT_UUID}`))
        .send({ title: 'Nope' })
        .expect(404);
    });

    it('should return 400 when updating with invalid UUID', () => {
      return client()
        .patch(endpoint(`/todo/${INVALID_UUID}`))
        .send({ title: 'Nope' })
        .expect(400);
    });
  });

  describe('DELETE /api/todo/:id', () => {
    it('should delete an existing todo and return confirmation message', async () => {
      const created = await client()
        .post(endpoint('/todo'))
        .send({ title: 'Delete Me' })
        .expect(201);

      await client()
        .delete(endpoint(`/todo/${created.body.id}`))
        .expect(200)
        .expect((res) => {
          expect(res.body).toEqual({
            message: `Todo with ID ${created.body.id} has been removed`,
          });
        });

      await client()
        .get(endpoint(`/todo/${created.body.id}`))
        .expect(404);
    });

    it('should return 404 when deleting non-existent todo', () => {
      return client()
        .delete(endpoint(`/todo/${NON_EXISTENT_UUID}`))
        .expect(404);
    });

    it('should return 400 when deleting with invalid UUID', () => {
      return client()
        .delete(endpoint(`/todo/${INVALID_UUID}`))
        .expect(400);
    });
  });
});
