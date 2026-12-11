import { jest } from '@jest/globals';
import { Test, TestingModule } from '@nestjs/testing';
import { AlertsController } from './alerts.controller';
import { AlertsService } from './alerts.service';

describe('AlertsController', () => {
  let controller: AlertsController;
  const alertsService = {
    findAll: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      controllers: [AlertsController],
      providers: [{ provide: AlertsService, useValue: alertsService }],
    }).compile();

    controller = module.get<AlertsController>(AlertsController);
  });

  it('delegates alerts lookup to AlertsService', async () => {
    const mockAlerts = {
      generatedAt: '2026-12-11T00:00:00.000Z',
      total: 1,
      alerts: [{ id: 'bin-1', type: 'bin_needs_pickup', severity: 'high' }],
    };
    alertsService.findAll.mockResolvedValue(mockAlerts);

    await expect(controller.findAll()).resolves.toEqual(mockAlerts);
    expect(alertsService.findAll).toHaveBeenCalledTimes(1);
  });
});
