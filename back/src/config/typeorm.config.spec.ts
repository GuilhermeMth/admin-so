import { ConfigService } from '@nestjs/config';
import { createTypeOrmOptions } from './typeorm.config.js';

describe('createTypeOrmOptions', () => {
  const makeConfigService = (values: Record<string, string | undefined>) =>
    ({
      get: vi.fn((key: string, defaultValue?: string) =>
        values[key] !== undefined ? values[key] : defaultValue,
      ),
    }) as unknown as ConfigService;

  it('should return default postgres options when no env vars are provided', () => {
    const configService = makeConfigService({});

    const options = createTypeOrmOptions(configService);

    expect(options).toEqual({
      type: 'postgres',
      host: 'localhost',
      port: 5432,
      username: 'postgres',
      password: 'postgres',
      database: 'admin_so',
      autoLoadEntities: true,
      synchronize: true,
      ssl: false,
    });
  });

  it('should use custom DB_* environment variables', () => {
    const configService = makeConfigService({
      DB_HOST: 'db.internal',
      DB_PORT: '5433',
      DB_USERNAME: 'admin',
      DB_PASSWORD: 'secret',
      DB_NAME: 'todos_db',
      DB_SSL: 'true',
      DB_SYNCHRONIZE: 'false',
    });

    const options = createTypeOrmOptions(configService);

    expect(options).toEqual({
      type: 'postgres',
      host: 'db.internal',
      port: 5433,
      username: 'admin',
      password: 'secret',
      database: 'todos_db',
      autoLoadEntities: true,
      synchronize: false,
      ssl: { rejectUnauthorized: false },
    });
  });

  it('should prioritize DATABASE_URL when provided', () => {
    const configService = makeConfigService({
      DATABASE_URL: 'postgresql://user:pass@pg.example.com:5432/prod_db',
      DB_HOST: 'ignored-host',
      NODE_ENV: 'production',
    });

    const options = createTypeOrmOptions(configService);

    expect(options).toEqual({
      type: 'postgres',
      url: 'postgresql://user:pass@pg.example.com:5432/prod_db',
      autoLoadEntities: true,
      synchronize: false,
      ssl: false,
    });
  });

  it('should disable synchronize by default in production', () => {
    const configService = makeConfigService({
      NODE_ENV: 'production',
    });

    const options = createTypeOrmOptions(configService);

    expect(options.synchronize).toBe(false);
  });

  it('should allow explicit DB_SYNCHRONIZE=true in production', () => {
    const configService = makeConfigService({
      NODE_ENV: 'production',
      DB_SYNCHRONIZE: 'true',
    });

    const options = createTypeOrmOptions(configService);

    expect(options.synchronize).toBe(true);
  });

  it('should prefer DB_USER over DB_USERNAME when both are set', () => {
    const configService = makeConfigService({
      DB_USER: 'compose_user',
      DB_USERNAME: 'legacy_user',
    });

    const options = createTypeOrmOptions(configService) as {
      username?: string;
    };

    expect(options.username).toBe('compose_user');
  });
});
