import { AppService } from './app.service.js';

describe('AppService', () => {
  let service: AppService;

  beforeEach(() => {
    service = new AppService();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should return "Olá Mundo"', () => {
    expect(service.getHello()).toBe('Olá Mundo');
  });
});
