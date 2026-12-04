import { MetricsService } from './metrics.service.js';

describe('MetricsService', () => {
  let service: MetricsService;

  beforeEach(() => {
    service = new MetricsService();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should return Prometheus text content type', () => {
    expect(service.getContentType()).toContain('text/plain');
  });

  it('should collect and return default Prometheus metrics', async () => {
    const metrics = await service.getMetrics();
    expect(metrics).toContain('# HELP');
    expect(metrics).toContain('process_cpu_');
  });
});
