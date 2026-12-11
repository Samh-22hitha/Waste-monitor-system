import { jest } from '@jest/globals';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Bin } from '../bins/entities/bin.entity';
import { Pickup } from '../pickups/entities/pickup.entity';
import { Report } from '../reports/entities/report.entity';
import { DashboardService } from './dashboard.service';

describe('DashboardService', () => {
  let service: DashboardService;

  const binsRepository = {
    count: jest.fn(),
  };

  const pickupQueryBuilder = {
    where: jest.fn().mockReturnThis(),
    andWhere: jest.fn().mockReturnThis(),
    getCount: jest.fn(),
  };

  const pickupsRepository = {
    createQueryBuilder: jest.fn(() => pickupQueryBuilder),
  };

  const reportQueryBuilder = {
    select: jest.fn().mockReturnThis(),
    addSelect: jest.fn().mockReturnThis(),
    groupBy: jest.fn().mockReturnThis(),
    getRawMany: jest.fn(),
  };

  const reportsRepository = {
    createQueryBuilder: jest.fn(() => reportQueryBuilder),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DashboardService,
        { provide: getRepositoryToken(Bin), useValue: binsRepository },
        { provide: getRepositoryToken(Pickup), useValue: pickupsRepository },
        { provide: getRepositoryToken(Report), useValue: reportsRepository },
      ],
    }).compile();

    service = module.get<DashboardService>(DashboardService);
  });

  it('returns bins needing pickup, pickups due, and reports by status', async () => {
    binsRepository.count
      .mockResolvedValueOnce(12)
      .mockResolvedValueOnce(4);
    pickupQueryBuilder.getCount.mockResolvedValueOnce(3);
    reportQueryBuilder.getRawMany
      .mockResolvedValueOnce([
        { status: 'new', count: '5' },
        { status: 'resolved', count: '2' },
      ])
      .mockResolvedValueOnce([
        { priority: 'high', count: '3' },
        { priority: 'medium', count: '4' },
      ]);

    const summary = await service.getSummary();

    expect(summary.totalBins).toBe(12);
    expect(summary.binsNeedingPickup).toBe(4);
    expect(summary.pickupsDue).toBe(3);
    expect(summary.reportsByStatus).toEqual({
      new: 5,
      in_progress: 0,
      resolved: 2,
      rejected: 0,
    });
    expect(summary.reportsByPriority).toEqual({
      low: 0,
      medium: 4,
      high: 3,
    });
    expect(typeof summary.generatedAt).toBe('string');
  });
});
