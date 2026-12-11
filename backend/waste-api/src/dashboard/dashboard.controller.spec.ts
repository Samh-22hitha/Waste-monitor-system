import { jest } from '@jest/globals';
import { Test, TestingModule } from '@nestjs/testing';
import { DashboardController } from './dashboard.controller';
import { DashboardService } from './dashboard.service';

describe('DashboardController', () => {
  let controller: DashboardController;
  const dashboardService = {
    getSummary: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      controllers: [DashboardController],
      providers: [{ provide: DashboardService, useValue: dashboardService }],
    }).compile();

    controller = module.get<DashboardController>(DashboardController);
  });

  it('delegates summary request to DashboardService', async () => {
    const mockSummary = {
      generatedAt: '2026-12-11T00:00:00.000Z',
      totalBins: 5,
      binsNeedingPickup: 2,
      pickupsDue: 1,
      reportsByStatus: { new: 1, in_progress: 0, resolved: 0, rejected: 0 },
    };
    dashboardService.getSummary.mockResolvedValue(mockSummary);

    await expect(controller.getSummary()).resolves.toEqual(mockSummary);
    expect(dashboardService.getSummary).toHaveBeenCalledTimes(1);
  });
});
