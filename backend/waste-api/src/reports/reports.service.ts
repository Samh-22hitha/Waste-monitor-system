import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import type { AuthUser } from '../users/users.service';
import { User } from '../users/entities/user.entity';
import { CreateReportDto } from './dto/create-report.dto';
import { QueryReportsDto } from './dto/query-reports.dto';
import { UpdateReportDto } from './dto/update-report.dto';
import { Report } from './entities/report.entity';

@Injectable()
export class ReportsService {
  constructor(
    @InjectRepository(Report)
    private readonly reportsRepository: Repository<Report>,
  ) {}

  private toResponse(report: Report) {
    return {
      id: report.id,
      issueType: report.issueType,
      description: report.description,
      location: report.location,
      latitude: report.latitude ?? null,
      longitude: report.longitude ?? null,
      photoDataUrl: report.photoDataUrl ?? null,
      status: report.status,
      priority: report.priority,
      reporterId: report.reporter?.id ?? null,
      reporterEmail: report.reporter?.email ?? null,
      createdAt: report.createdAt,
      updatedAt: report.updatedAt,
    };
  }

  private canReadAll(user?: AuthUser) {
    if (!user) return true;
    return user.roles.includes('admin') || user.roles.includes('collector');
  }

  async create(dto: CreateReportDto, user?: AuthUser) {
    const report = this.reportsRepository.create({
      issueType: dto.issueType,
      description: dto.description,
      location: dto.location,
      latitude: dto.latitude ?? null,
      longitude: dto.longitude ?? null,
      photoDataUrl: dto.photoDataUrl ?? null,
      priority: dto.priority ?? 'medium',
      reporter: user ? ({ id: Number(user.id), email: user.email } as User) : null,
    });

    const saved = await this.reportsRepository.save(report);
    const full = await this.reportsRepository.findOne({
      where: { id: saved.id },
      relations: { reporter: true },
    });
    return this.toResponse(full ?? saved);
  }

  async findAll(query: QueryReportsDto = {}, user?: AuthUser) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 10;
    const safePage = Number.isFinite(page) && page > 0 ? Math.floor(page) : 1;
    const safeLimit =
      Number.isFinite(limit) && limit > 0
        ? Math.min(Math.floor(limit), 100)
        : 10;

    const qb = this.reportsRepository
      .createQueryBuilder('report')
      .leftJoinAndSelect('report.reporter', 'reporter');

    if (user && !this.canReadAll(user)) {
      qb.andWhere('reporter.id = :reporterId', {
        reporterId: Number(user.id),
      });
    }

    if (query.priority) {
      qb.andWhere('report.priority = :priority', { priority: query.priority });
    }

    if (query.status) {
      qb.andWhere('report.status = :status', { status: query.status });
    }

    if (query.location?.trim()) {
      qb.andWhere('report.location ILIKE :location', {
        location: `%${query.location.trim()}%`,
      });
    }

    const searchTerm = (query.search ?? query.q)?.trim();
    if (searchTerm) {
      qb.andWhere(
        '(report.issueType ILIKE :search OR report.description ILIKE :search OR report.location ILIKE :search)',
        { search: `%${searchTerm}%` },
      );
    }

    if (query.date) {
      const start = new Date(`${query.date}T00:00:00.000Z`);
      const end = new Date(start.getTime() + 86_400_000);
      qb.andWhere(
        'report.createdAt >= :dateStart AND report.createdAt < :dateEnd',
        { dateStart: start, dateEnd: end },
      );
    }

    if (query.dateFrom) {
      qb.andWhere('report.createdAt >= :dateFrom', {
        dateFrom: new Date(query.dateFrom),
      });
    }

    if (query.dateTo) {
      qb.andWhere('report.createdAt <= :dateTo', {
        dateTo: new Date(query.dateTo),
      });
    }

    if (query.sort === 'priority') {
      qb.addSelect(
        "CASE report.priority WHEN 'high' THEN 1 WHEN 'medium' THEN 2 WHEN 'low' THEN 3 ELSE 4 END",
        'priority_rank',
      )
        .orderBy('priority_rank', 'ASC')
        .addOrderBy('report.createdAt', 'DESC');
    } else {
      qb.orderBy('report.createdAt', 'DESC');
    }

    const [reports, total] = await qb
      .skip((safePage - 1) * safeLimit)
      .take(safeLimit)
      .getManyAndCount();

    return {
      data: reports.map((report) => this.toResponse(report)),
      meta: {
        total,
        page: safePage,
        limit: safeLimit,
        totalPages: Math.ceil(total / safeLimit),
      },
    };
  }

  async findOne(id: number, user?: AuthUser) {
    const where =
      user && !this.canReadAll(user)
        ? { id, reporter: { id: Number(user.id) } }
        : { id };

    const report = await this.reportsRepository.findOne({
      where,
      relations: { reporter: true },
    });

    if (!report) throw new NotFoundException(`Report ${id} was not found`);
    return this.toResponse(report);
  }

  async update(id: number, dto: UpdateReportDto) {
    const report = await this.reportsRepository.findOne({
      where: { id },
      relations: { reporter: true },
    });
    if (!report) throw new NotFoundException(`Report ${id} was not found`);

    if (dto.issueType !== undefined) report.issueType = dto.issueType;
    if (dto.description !== undefined) report.description = dto.description;
    if (dto.location !== undefined) report.location = dto.location;
    if (dto.latitude !== undefined) report.latitude = dto.latitude;
    if (dto.longitude !== undefined) report.longitude = dto.longitude;
    if (dto.photoDataUrl !== undefined) report.photoDataUrl = dto.photoDataUrl;
    if (dto.priority !== undefined) report.priority = dto.priority;
    if (dto.status !== undefined) report.status = dto.status;

    const saved = await this.reportsRepository.save(report);
    return this.toResponse(saved);
  }

  async remove(id: number) {
    const result = await this.reportsRepository.delete(id);
    if (!result.affected) {
      throw new NotFoundException(`Report ${id} was not found`);
    }
    return { message: `Report ${id} deleted` };
  }
}
