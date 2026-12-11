import { jest } from '@jest/globals';
import { NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Report } from './entities/report.entity';
import { ReportsService } from './reports.service';

describe('ReportsService', () => {
  let service: ReportsService;

  const queryBuilder = {
    leftJoinAndSelect: jest.fn().mockReturnThis(),
    andWhere: jest.fn().mockReturnThis(),
    addSelect: jest.fn().mockReturnThis(),
    orderBy: jest.fn().mockReturnThis(),
    addOrderBy: jest.fn().mockReturnThis(),
    skip: jest.fn().mockReturnThis(),
    take: jest.fn().mockReturnThis(),
    getManyAndCount: jest.fn(),
  };

  const reportsRepository = {
    create: jest.fn(),
    save: jest.fn(),
    findOne: jest.fn(),
    delete: jest.fn(),
    createQueryBuilder: jest.fn(() => queryBuilder),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ReportsService,
        { provide: getRepositoryToken(Report), useValue: reportsRepository },
      ],
    }).compile();

    service = module.get<ReportsService>(ReportsService);
  });

  it('creates a report with priority and attaches reporter', async () => {
    const now = new Date();
    const created = {
      id: 10,
      issueType: 'overflow',
      description: 'Bin overflowing',
      location: 'Main St',
      status: 'new',
      priority: 'high',
      reporter: { id: 5, email: 'resident@example.com' },
      createdAt: now,
      updatedAt: now,
    };

    reportsRepository.create.mockReturnValue(created);
    reportsRepository.save.mockResolvedValue(created);
    reportsRepository.findOne.mockResolvedValue(created);

    const result = await service.create(
      {
        issueType: 'overflow',
        description: 'Bin overflowing',
        location: 'Main St',
        priority: 'high',
      },
      { id: '5', email: 'resident@example.com', roles: ['resident'] },
    );

    expect(reportsRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({ priority: 'high' }),
    );
    expect(result).toMatchObject({
      id: 10,
      priority: 'high',
      reporterId: 5,
      reporterEmail: 'resident@example.com',
    });
  });

  it('filters reports by priority, status, date, location, and search and scopes residents', async () => {
    queryBuilder.getManyAndCount.mockResolvedValue([[], 0]);

    await service.findAll(
      {
        priority: 'high',
        status: 'new',
        date: '2026-12-11',
        location: 'Oak',
        search: 'overflow',
        sort: 'priority',
      },
      { id: '9', email: 'res@example.com', roles: ['resident'] },
    );

    expect(queryBuilder.andWhere).toHaveBeenCalledWith(
      'reporter.id = :reporterId',
      { reporterId: 9 },
    );
    expect(queryBuilder.andWhere).toHaveBeenCalledWith(
      'report.priority = :priority',
      { priority: 'high' },
    );
    expect(queryBuilder.andWhere).toHaveBeenCalledWith(
      'report.status = :status',
      { status: 'new' },
    );
    expect(queryBuilder.andWhere).toHaveBeenCalledWith(
      'report.location ILIKE :location',
      { location: '%Oak%' },
    );
    expect(queryBuilder.andWhere).toHaveBeenCalledWith(
      '(report.issueType ILIKE :search OR report.description ILIKE :search OR report.location ILIKE :search)',
      { search: '%overflow%' },
    );
    expect(queryBuilder.orderBy).toHaveBeenCalledWith('priority_rank', 'ASC');
  });

  it('throws NotFoundException when resident accesses another user report', async () => {
    reportsRepository.findOne.mockResolvedValue(null);

    await expect(
      service.findOne(1, {
        id: '9',
        email: 'res@example.com',
        roles: ['resident'],
      }),
    ).rejects.toThrow(NotFoundException);

    expect(reportsRepository.findOne).toHaveBeenCalledWith({
      where: { id: 1, reporter: { id: 9 } },
      relations: { reporter: true },
    });
  });
});
