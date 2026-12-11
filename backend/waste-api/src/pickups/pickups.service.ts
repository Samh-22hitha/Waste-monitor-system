import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import type { AuthUser } from '../users/users.service';
import { Bin } from '../bins/entities/bin.entity';
import { User } from '../users/entities/user.entity';
import { CreatePickupDto } from './dto/create-pickup.dto';
import { QueryPickupsDto } from './dto/query-pickups.dto';
import { ConfirmHandoffDto, RecordHandoffDto } from './dto/record-handoff.dto';
import { UpdatePickupDto } from './dto/update-pickup.dto';
import { Pickup } from './entities/pickup.entity';
import { WasteHandoff } from './entities/waste-handoff.entity';

@Injectable()
export class PickupsService {
  constructor(
    @InjectRepository(Pickup)
    private readonly pickups: Repository<Pickup>,
    @InjectRepository(Bin)
    private readonly bins: Repository<Bin>,
    @InjectRepository(User)
    private readonly users: Repository<User>,
    @InjectRepository(WasteHandoff)
    private readonly handoffs: Repository<WasteHandoff>,
  ) {}

  private toHandoffResponse(handoff: WasteHandoff) {
    return {
      id: handoff.id,
      receivingFacility: handoff.receivingFacility,
      materialType: handoff.materialType,
      quantity: Number(handoff.quantity),
      unit: handoff.unit,
      handoffAt: handoff.handoffAt,
      confirmed: handoff.confirmed,
      confirmationReference: handoff.confirmationReference,
      confirmedAt: handoff.confirmedAt,
      notes: handoff.notes,
      photoDataUrl: handoff.photoDataUrl ?? null,
      recordedById: handoff.recordedBy?.id ?? null,
      recordedByEmail: handoff.recordedBy?.email ?? null,
      confirmedById: handoff.confirmedBy?.id ?? null,
      confirmedByEmail: handoff.confirmedBy?.email ?? null,
      createdAt: handoff.createdAt,
      updatedAt: handoff.updatedAt,
    };
  }

  private toResponse(pickup: Pickup) {
    return {
      id: pickup.id,
      binId: pickup.bin.id,
      binName: pickup.bin.name,
      binAddress: pickup.bin.address,
      binFillLevelPercent: pickup.bin.fillLevelPercent,
      collectorId: pickup.collector?.id ?? null,
      collectorEmail: pickup.collector?.email ?? null,
      scheduledAt: pickup.scheduledAt,
      status: pickup.status,
      completedAt: pickup.completedAt,
      notes: pickup.notes,
      handoff: pickup.handoff ? this.toHandoffResponse(pickup.handoff) : null,
      createdAt: pickup.createdAt,
      updatedAt: pickup.updatedAt,
    };
  }

  private async loadPickupForUser(id: number, user: AuthUser) {
    const isAdmin = user.roles.includes('admin');
    const pickup = await this.pickups.findOne({
      where: isAdmin
        ? { id }
        : { id, collector: { id: Number(user.id) } },
      relations: {
        bin: true,
        collector: true,
        handoff: {
          recordedBy: true,
          confirmedBy: true,
        },
      },
    });

    if (!pickup) throw new NotFoundException(`Pickup ${id} was not found`);
    return pickup;
  }

  async create(dto: CreatePickupDto) {
    const bin = await this.bins.findOneBy({ id: dto.binId });
    if (!bin) throw new NotFoundException(`Bin ${dto.binId} was not found`);

    let collector: User | null = null;
    if (dto.collectorId !== undefined) {
      collector = await this.users.findOneBy({ id: dto.collectorId });
      if (!collector) {
        throw new NotFoundException(`User ${dto.collectorId} was not found`);
      }
      if (collector.role !== 'collector') {
        throw new BadRequestException('Assigned user must have the collector role');
      }
    }

    const pickup = this.pickups.create({
      bin,
      collector,
      scheduledAt: new Date(dto.scheduledAt),
      notes: dto.notes ?? null,
    });

    const saved = await this.pickups.save(pickup);
    return this.toResponse(saved);
  }

  async findAll(user: AuthUser, query: QueryPickupsDto = {}) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 10;
    const safePage = Number.isFinite(page) && page > 0 ? Math.floor(page) : 1;
    const safeLimit =
      Number.isFinite(limit) && limit > 0
        ? Math.min(Math.floor(limit), 100)
        : 10;

    const qb = this.pickups
      .createQueryBuilder('pickup')
      .leftJoinAndSelect('pickup.bin', 'bin')
      .leftJoinAndSelect('pickup.collector', 'collector')
      .leftJoinAndSelect('pickup.handoff', 'handoff')
      .leftJoinAndSelect('handoff.recordedBy', 'recordedBy')
      .leftJoinAndSelect('handoff.confirmedBy', 'confirmedBy');

    if (!user.roles.includes('admin')) {
      qb.andWhere('collector.id = :authCollectorId', {
        authCollectorId: Number(user.id),
      });
    }

    if (query.collectorId) {
      if (query.collectorId === 'unassigned') {
        qb.andWhere('pickup.collector IS NULL');
      } else {
        qb.andWhere('collector.id = :filterCollectorId', {
          filterCollectorId: Number(query.collectorId),
        });
      }
    }

    if (query.status) {
      qb.andWhere('pickup.status = :status', { status: query.status });
    }

    if (query.date) {
      const start = new Date(`${query.date}T00:00:00.000Z`);
      const end = new Date(start.getTime() + 86_400_000);
      qb.andWhere(
        'pickup.scheduledAt >= :dateStart AND pickup.scheduledAt < :dateEnd',
        { dateStart: start, dateEnd: end },
      );
    }

    if (query.dateFrom) {
      qb.andWhere('pickup.scheduledAt >= :dateFrom', {
        dateFrom: new Date(query.dateFrom),
      });
    }

    if (query.dateTo) {
      qb.andWhere('pickup.scheduledAt <= :dateTo', {
        dateTo: new Date(query.dateTo),
      });
    }

    const searchTerm = (query.search ?? query.q)?.trim();
    if (searchTerm) {
      qb.andWhere(
        '(bin.name ILIKE :search OR bin.address ILIKE :search OR pickup.notes ILIKE :search OR handoff.receivingFacility ILIKE :search OR handoff.materialType ILIKE :search)',
        { search: `%${searchTerm}%` },
      );
    }

    const [pickups, total] = await qb
      .orderBy('pickup.scheduledAt', 'ASC')
      .skip((safePage - 1) * safeLimit)
      .take(safeLimit)
      .getManyAndCount();

    return {
      data: pickups.map((pickup) => this.toResponse(pickup)),
      meta: {
        total,
        page: safePage,
        limit: safeLimit,
        totalPages: Math.ceil(total / safeLimit),
      },
    };
  }

  async findOne(id: number, user: AuthUser) {
    const pickup = await this.loadPickupForUser(id, user);
    return this.toResponse(pickup);
  }

  async update(id: number, dto: UpdatePickupDto, user: AuthUser) {
    const isAdmin = user.roles.includes('admin');

    if (!isAdmin) {
      if (!user.roles.includes('collector')) {
        throw new ForbiddenException();
      }

      if (
        dto.status === undefined ||
        Object.entries(dto).some(
          ([key, value]) => key !== 'status' && value !== undefined,
        )
      ) {
        throw new ForbiddenException(
          'Collectors may update only pickup status',
        );
      }

      if (!['in_progress', 'completed', 'missed'].includes(dto.status)) {
        throw new BadRequestException('Invalid collector status change');
      }

      const result = await this.pickups
        .createQueryBuilder()
        .update(Pickup)
        .set({
          status: dto.status,
          completedAt: dto.status === 'completed' ? new Date() : null,
        })
        .where('"id" = :id AND "collector_id" = :collectorId', {
          id,
          collectorId: Number(user.id),
        })
        .execute();

      if (!result.affected) {
        throw new NotFoundException(`Pickup ${id} was not found`);
      }

      return this.findOne(id, user);
    }

    const changes: Partial<Pickup> = {};

    if (dto.binId !== undefined) {
      const bin = await this.bins.findOneBy({ id: dto.binId });
      if (!bin) throw new NotFoundException(`Bin ${dto.binId} was not found`);
      changes.bin = bin;
    }

    if (dto.collectorId !== undefined) {
      const collector = await this.users.findOneBy({ id: dto.collectorId });
      if (!collector) {
        throw new NotFoundException(`User ${dto.collectorId} was not found`);
      }
      if (collector.role !== 'collector') {
        throw new BadRequestException('Assigned user must have the collector role');
      }
      changes.collector = collector;
    }

    if (dto.scheduledAt !== undefined) {
      changes.scheduledAt = new Date(dto.scheduledAt);
    }
    if (dto.notes !== undefined) changes.notes = dto.notes;
    if (dto.status !== undefined) {
      changes.status = dto.status;
      changes.completedAt = dto.status === 'completed' ? new Date() : null;
    }

    if (Object.keys(changes).length === 0) {
      throw new BadRequestException('Provide at least one field to update');
    }

    const result = await this.pickups.update(id, changes);
    if (!result.affected) {
      throw new NotFoundException(`Pickup ${id} was not found`);
    }

    return this.findOne(id, user);
  }

  async getHandoff(pickupId: number, user: AuthUser) {
    const pickup = await this.loadPickupForUser(pickupId, user);
    if (!pickup.handoff) {
      throw new NotFoundException(
        `No waste handoff recorded for pickup ${pickupId}`,
      );
    }
    return this.toHandoffResponse(pickup.handoff);
  }

  async recordHandoff(
    pickupId: number,
    dto: RecordHandoffDto,
    user: AuthUser,
  ) {
    const pickup = await this.loadPickupForUser(pickupId, user);

    if (pickup.status === 'cancelled' || pickup.status === 'missed') {
      throw new BadRequestException(
        'Cannot record waste handoff for a missed or cancelled pickup',
      );
    }

    const existing = pickup.handoff;
    const isConfirmed = dto.confirmed ?? existing?.confirmed ?? false;
    const actor = { id: Number(user.id) } as User;

    const handoff = existing ?? this.handoffs.create({ pickup });
    handoff.receivingFacility = dto.receivingFacility.trim();
    handoff.materialType = dto.materialType.trim();
    handoff.quantity = dto.quantity;
    handoff.unit = dto.unit ?? existing?.unit ?? 'kg';
    handoff.handoffAt = dto.handoffAt
      ? new Date(dto.handoffAt)
      : existing?.handoffAt ?? new Date();
    handoff.confirmed = isConfirmed;
    handoff.confirmationReference =
      dto.confirmationReference !== undefined
        ? dto.confirmationReference.trim() || null
        : existing?.confirmationReference ?? null;
    handoff.notes =
      dto.notes !== undefined
        ? dto.notes.trim() || null
        : existing?.notes ?? null;
    handoff.photoDataUrl =
      dto.photoDataUrl !== undefined
        ? dto.photoDataUrl
        : existing?.photoDataUrl ?? null;
    handoff.recordedBy = actor;

    if (isConfirmed) {
      handoff.confirmedAt = existing?.confirmedAt ?? new Date();
      handoff.confirmedBy = existing?.confirmedBy ?? actor;
    } else {
      handoff.confirmedAt = null;
      handoff.confirmedBy = null;
    }

    await this.handoffs.save(handoff);
    return this.findOne(pickupId, user);
  }

  async confirmHandoff(
    pickupId: number,
    dto: ConfirmHandoffDto,
    user: AuthUser,
  ) {
    const pickup = await this.loadPickupForUser(pickupId, user);
    if (!pickup.handoff) {
      throw new NotFoundException(
        `No waste handoff recorded for pickup ${pickupId}`,
      );
    }

    const handoff = pickup.handoff;
    handoff.confirmed = true;
    handoff.confirmedAt = new Date();
    handoff.confirmedBy = { id: Number(user.id) } as User;
    if (dto.confirmationReference !== undefined) {
      handoff.confirmationReference = dto.confirmationReference.trim() || null;
    }
    if (dto.notes !== undefined) {
      handoff.notes = dto.notes.trim() || null;
    }

    await this.handoffs.save(handoff);
    return this.findOne(pickupId, user);
  }

  async remove(id: number) {
    const result = await this.pickups.delete(id);
    if (!result.affected) {
      throw new NotFoundException(`Pickup ${id} was not found`);
    }
    return { message: `Pickup ${id} deleted` };
  }
}
