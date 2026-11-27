import { Test, TestingModule } from '@nestjs/testing';
import { HealthController } from './health.controller.js';
import { HealthCheckService, TypeOrmHealthIndicator } from '@nestjs/terminus';

describe('HealthController', () => {
  let controller: HealthController;

  const mockHealthCheckService = {
    check: vi.fn((indicators) => Promise.all(indicators.map((fn: any) => fn()))),
  };

  const mockTypeOrmHealthIndicator = {
    pingCheck: vi.fn(() => Promise.resolve({ database: { status: 'up' } })),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [HealthController],
      providers: [
        { provide: HealthCheckService, useValue: mockHealthCheckService },
        { provide: TypeOrmHealthIndicator, useValue: mockTypeOrmHealthIndicator },
      ],
    }).compile();

    controller = module.get<HealthController>(HealthController);
  });

  it('should verify the health of the application', async () => {
    await controller.check();

    expect(mockTypeOrmHealthIndicator.pingCheck).toHaveBeenCalledWith('database', { timeout: 3000 });
  });
});
