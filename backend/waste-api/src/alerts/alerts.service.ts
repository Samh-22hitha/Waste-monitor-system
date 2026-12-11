import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, LessThan, MoreThanOrEqual, Repository } from 'typeorm';
import { Bin } from '../bins/entities/bin.entity';
import { Pickup } from '../pickups/entities/pickup.entity';

@Injectable()
export class AlertsService {
  constructor(
    @InjectRepository(Bin)
    private readonly binsRepository: Repository<Bin>,
    @InjectRepository(Pickup)
    private readonly pickupsRepository: Repository<Pickup>,
  ) {}

  async findAll() {
    const now = new Date();

    const [bins, overduePickups] = await Promise.all([
      this.binsRepository.find({
        where: { fillLevelPercent: MoreThanOrEqual(80) },
        order: { fillLevelPercent: 'DESC' },
      }),

      this.pickupsRepository.find({
        where: {
          status: In(['scheduled', 'in_progress']),
          scheduledAt: LessThan(now),
        },
        relations: { bin: true, collector: true },
        order: { scheduledAt: 'ASC' },
      }),
    ]);

    const binAlerts = bins.map((bin) => ({
      id: `bin-${bin.id}`,
      type: 'bin_needs_pickup',
      severity: bin.fillLevelPercent >= 90 ? 'high' : 'warning',
      message: `${bin.name} is ${bin.fillLevelPercent}% full.`,
      binId: bin.id,
      binName: bin.name,
      address: bin.address,
      fillLevelPercent: bin.fillLevelPercent,
      createdAt: bin.updatedAt,
    }));

    const pickupAlerts = overduePickups.map((pickup) => ({
      id: `pickup-${pickup.id}`,
      type: 'pickup_overdue',
      severity: 'high',
      message: `Pickup ${pickup.id} for ${pickup.bin.name} is overdue.`,
      pickupId: pickup.id,
      binId: pickup.bin.id,
      binName: pickup.bin.name,
      collectorId: pickup.collector?.id ?? null,
      collectorEmail: pickup.collector?.email ?? null,
      status: pickup.status,
      scheduledAt: pickup.scheduledAt,
      createdAt: pickup.updatedAt,
    }));

    const alerts = [...binAlerts, ...pickupAlerts];

    return {
      generatedAt: now.toISOString(),
      total: alerts.length,
      alerts,
    };
  }
}