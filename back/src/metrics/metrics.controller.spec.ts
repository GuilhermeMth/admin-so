import { Test, TestingModule } from '@nestjs/testing';
import { MetricsController } from './metrics.controller.js';
import { MetricsService } from './metrics.service.js';

describe('MetricsController', () => {
  let controller: MetricsController;

  const mockMetricsService = {
    getMetrics: vi.fn(() => Promise.resolve('# HELP nodejs_version_info\n')),
  };

  beforeEach(async () => {
    vi.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      controllers: [MetricsController],
      providers: [{ provide: MetricsService, useValue: mockMetricsService }],
    }).compile();

    controller = module.get<MetricsController>(MetricsController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('should return metrics from MetricsService', async () => {
    const result = await controller.getMetrics();

    expect(mockMetricsService.getMetrics).toHaveBeenCalledTimes(1);
    expect(result).toContain('# HELP nodejs_version_info');
  });
});
