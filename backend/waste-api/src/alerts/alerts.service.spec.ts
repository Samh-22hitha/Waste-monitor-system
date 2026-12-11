import { jest } from '@jest/globals';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Bin } from '../bins/entities/bin.entity';
import { Pickup } from '../pickups/entities/pickup.entity';
import { AlertsService } from './alerts.service';

describe('AlertsService', () => {
  let service: AlertsService;

  const binsRepository = {
    find: jest.fn(),
  };

  const pickupsRepository = {
    find: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AlertsService,
        { provide: getRepositoryToken(Bin), useValue: binsRepository },
        { provide: getRepositoryToken(Pickup), useValue: pickupsRepository },
      ],
    }).compile();

    service = module.get<AlertsService>(AlertsService);
  });

  it('lists nearly full bins and overdue pickups', async () => {
    const now = new Date('2026-12-11T10:00:00.000Z');
    const scheduledAt = new Date('2026-12-10T10:00:00.000Z');

    binsRepository.find.mockResolvedValueOnce([
      {
        id: 1,
        name: 'Bin North',
        address: '100 Main St',
        fillLevelPercent: 95,
        updatedAt: now,
      },
      {
        id: 2,
        name: 'Bin South',
        address: '200 Oak Ave',
        fillLevelPercent: 82,
        updatedAt: now,
      },
    ]);

    pickupsRepository.find.mockResolvedValueOnce([
      {
        id: 7,
        status: 'scheduled',
        scheduledAt,
        updatedAt: now,
        bin: { id: 1, name: 'Bin North' },
        collector: { id: 3, email: 'collector@example.com' },
      },
    ]);

    const result = await service.findAll();

    expect(result.total).toBe(3);
    expect(result.alerts[0]).toMatchObject({
      id: 'bin-1',
      type: 'bin_needs_pickup',
      severity: 'high',
      binId: 1,
      binName: 'Bin North',
      fillLevelPercent: 95,
    });
    expect(result.alerts[1]).toMatchObject({
      id: 'bin-2',
      type: 'bin_needs_pickup',
      severity: 'warning',
      binId: 2,
      fillLevelPercent: 82,
    });
    expect(result.alerts[2]).toMatchObject({
      id: 'pickup-7',
      type: 'pickup_overdue',
      severity: 'high',
      pickupId: 7,
      binId: 1,
      binName: 'Bin North',
      collectorId: 3,
    });
  });
});
