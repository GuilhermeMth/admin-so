import { HealthCheckService, TypeOrmHealthIndicator } from '@nestjs/terminus';
import { Test, TestingModule } from '@nestjs/testing';
import { HealthController } from './health.controller.js';

describe('HealthController', () => {
  let controller: HealthController;

  const mockHealthCheckService = {
    check: vi.fn((indicators: Array<() => Promise<unknown>>) =>
      Promise.all(indicators.map((fn) => fn())),
    ),
  };

  const mockTypeOrmHealthIndicator = {
    pingCheck: vi.fn(() => Promise.resolve({ database: { status: 'up' } })),
  };

  beforeEach(async () => {
    vi.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      controllers: [HealthController],
      providers: [
        { provide: HealthCheckService, useValue: mockHealthCheckService },
        {
          provide: TypeOrmHealthIndicator,
          useValue: mockTypeOrmHealthIndicator,
        },
      ],
    }).compile();

    controller = module.get<HealthController>(HealthController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('should verify the health of the application and database', async () => {
    const result = await controller.check();

    expect(mockHealthCheckService.check).toHaveBeenCalledTimes(1);
    expect(mockTypeOrmHealthIndicator.pingCheck).toHaveBeenCalledWith(
      'database',
      { timeout: 3000 },
    );
    expect(result).toEqual([{ database: { status: 'up' } }]);
  });

  it('should propagate errors when database pingCheck fails', async () => {
    mockTypeOrmHealthIndicator.pingCheck.mockRejectedValueOnce(
      new Error('Database connection failed'),
    );

    await expect(controller.check()).rejects.toThrow(
      'Database connection failed',
    );
  });
});
