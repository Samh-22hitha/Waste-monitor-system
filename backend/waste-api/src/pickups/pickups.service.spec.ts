import { jest } from '@jest/globals';
import { BadRequestException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Bin } from '../bins/entities/bin.entity';
import { User } from '../users/entities/user.entity';
import { Pickup } from './entities/pickup.entity';
import { WasteHandoff } from './entities/waste-handoff.entity';
import { PickupsService } from './pickups.service';

describe('PickupsService', () => {
  let service: PickupsService;

  const queryBuilder = {
    leftJoinAndSelect: jest.fn().mockReturnThis(),
    andWhere: jest.fn().mockReturnThis(),
    orderBy: jest.fn().mockReturnThis(),
    skip: jest.fn().mockReturnThis(),
    take: jest.fn().mockReturnThis(),
    getManyAndCount: jest.fn(),
  };

  const pickupsRepository = {
    create: jest.fn(),
    save: jest.fn(),
    findOne: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
    createQueryBuilder: jest.fn(() => queryBuilder),
  };

  const binsRepository = {
    findOneBy: jest.fn(),
  };

  const usersRepository = {
    findOneBy: jest.fn(),
  };

  const handoffsRepository = {
    create: jest.fn((data: Record<string, unknown>) => ({ ...data })),
    save: jest.fn(async (data: Record<string, unknown>) => data),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PickupsService,
        { provide: getRepositoryToken(Pickup), useValue: pickupsRepository },
        { provide: getRepositoryToken(Bin), useValue: binsRepository },
        { provide: getRepositoryToken(User), useValue: usersRepository },
        {
          provide: getRepositoryToken(WasteHandoff),
          useValue: handoffsRepository,
        },
      ],
    }).compile();

    service = module.get<PickupsService>(PickupsService);
  });

  it('filters pickups by status, date, and assigned collector for admin', async () => {
    queryBuilder.getManyAndCount.mockResolvedValue([[], 0]);

    await service.findAll(
      { id: '2', email: 'admin@example.com', roles: ['admin'] },
      {
        status: 'scheduled',
        date: '2026-12-11',
        collectorId: '3',
      },
    );

    expect(queryBuilder.andWhere).toHaveBeenCalledWith(
      'collector.id = :filterCollectorId',
      { filterCollectorId: 3 },
    );
    expect(queryBuilder.andWhere).toHaveBeenCalledWith(
      'pickup.status = :status',
      { status: 'scheduled' },
    );
    expect(queryBuilder.andWhere).toHaveBeenCalledWith(
      'pickup.scheduledAt >= :dateStart AND pickup.scheduledAt < :dateEnd',
      expect.any(Object),
    );
  });

  it('records and confirms a verified waste handoff on an active pickup', async () => {
    const now = new Date('2026-12-11T12:00:00.000Z');
    const pickupRecord = {
      id: 4,
      status: 'completed',
      scheduledAt: now,
      completedAt: now,
      notes: null,
      createdAt: now,
      updatedAt: now,
      bin: {
        id: 1,
        name: 'Bin North',
        address: '100 Main St',
        fillLevelPercent: 90,
      },
      collector: { id: 3, email: 'collector@example.com' },
      handoff: null as unknown,
    };

    const savedHandoff = {
      id: 1,
      receivingFacility: 'GreenCycle MRF',
      materialType: 'mixed_recyclables',
      quantity: 145.5,
      unit: 'kg',
      handoffAt: now,
      confirmed: true,
      confirmationReference: 'MRF-2026-001',
      confirmedAt: now,
      notes: 'Weighted at gate 2',
      recordedBy: { id: 3, email: 'collector@example.com' },
      confirmedBy: { id: 3, email: 'collector@example.com' },
      createdAt: now,
      updatedAt: now,
    };

    pickupsRepository.findOne
      .mockResolvedValueOnce(pickupRecord)
      .mockResolvedValueOnce({ ...pickupRecord, handoff: savedHandoff });

    const result = await service.recordHandoff(
      4,
      {
        receivingFacility: 'GreenCycle MRF',
        materialType: 'mixed_recyclables',
        quantity: 145.5,
        unit: 'kg',
        handoffAt: now.toISOString(),
        confirmed: true,
        confirmationReference: 'MRF-2026-001',
        notes: 'Weighted at gate 2',
      },
      { id: '3', email: 'collector@example.com', roles: ['collector'] },
    );

    expect(handoffsRepository.save).toHaveBeenCalledTimes(1);
    expect(result.handoff).toMatchObject({
      receivingFacility: 'GreenCycle MRF',
      materialType: 'mixed_recyclables',
      quantity: 145.5,
      unit: 'kg',
      confirmed: true,
      confirmationReference: 'MRF-2026-001',
    });
  });

  it('rejects recording waste handoff on a cancelled pickup', async () => {
    pickupsRepository.findOne.mockResolvedValueOnce({
      id: 8,
      status: 'cancelled',
      bin: { id: 1, name: 'Bin', address: 'Addr', fillLevelPercent: 50 },
      collector: { id: 3, email: 'c@example.com' },
      handoff: null,
    });

    await expect(
      service.recordHandoff(
        8,
        {
          receivingFacility: 'MRF',
          materialType: 'plastic',
          quantity: 10,
        },
        { id: '3', email: 'c@example.com', roles: ['collector'] },
      ),
    ).rejects.toThrow(BadRequestException);
  });
});
