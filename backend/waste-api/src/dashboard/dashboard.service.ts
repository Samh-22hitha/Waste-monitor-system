import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { MoreThanOrEqual, Repository } from 'typeorm';
import { Bin } from '../bins/entities/bin.entity';
import { Pickup } from '../pickups/entities/pickup.entity';
import { Report } from '../reports/entities/report.entity';

@Injectable()
export class DashboardService {
  constructor(
    @InjectRepository(Bin)
    private readonly binsRepository: Repository<Bin>,
    @InjectRepository(Pickup)
    private readonly pickupsRepository: Repository<Pickup>,
    @InjectRepository(Report)
    private readonly reportsRepository: Repository<Report>,
  ) {}

  async getSummary() {
    const now = new Date();

    const [
      totalBins,
      binsNeedingPickup,
      pickupsDue,
      reportRows,
      reportPriorityRows,
    ] = await Promise.all([
      this.binsRepository.count(),

      this.binsRepository.count({
        where: { fillLevelPercent: MoreThanOrEqual(80) },
      }),

      this.pickupsRepository
        .createQueryBuilder('pickup')
        .where('pickup.status IN (:...statuses)', {
          statuses: ['scheduled', 'in_progress'],
        })
        .andWhere('pickup.scheduledAt <= :now', { now })
        .getCount(),

      this.reportsRepository
        .createQueryBuilder('report')
        .select('report.status', 'status')
        .addSelect('COUNT(*)', 'count')
        .groupBy('report.status')
        .getRawMany<{ status: string; count: string }>(),

      this.reportsRepository
        .createQueryBuilder('report')
        .select('report.priority', 'priority')
        .addSelect('COUNT(*)', 'count')
        .groupBy('report.priority')
        .getRawMany<{ priority: string; count: string }>(),
    ]);

    const reportsByStatus: Record<string, number> = {
      new: 0,
      in_progress: 0,
      resolved: 0,
      rejected: 0,
    };
    for (const row of reportRows) {
      reportsByStatus[row.status] = Number(row.count);
    }

    const reportsByPriority: Record<string, number> = {
      low: 0,
      medium: 0,
      high: 0,
    };
    for (const row of reportPriorityRows) {
      reportsByPriority[row.priority] = Number(row.count);
    }

    return {
      generatedAt: now.toISOString(),
      totalBins,
      binsNeedingPickup,
      pickupsDue,
      reportsByStatus,
      reportsByPriority,
    };
  }
}
