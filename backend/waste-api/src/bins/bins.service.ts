import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Bin } from './entities/bin.entity';
import { CreateBinDto } from './dto/create-bin.dto';
import { UpdateBinDto } from './dto/update-bin.dto';

@Injectable()
export class BinsService {
  constructor(
    @InjectRepository(Bin)
    private readonly binsRepository: Repository<Bin>,
  ) {}

  private addCapacityInfo(bin: Bin) {
    const fill = bin.fillLevelPercent ?? 0;

    return {
      ...bin,
      needsPickup: fill >= 80,
      estimatedRemainingLiters: Math.ceil(
        bin.capacityLiters * (100 - fill) / 100,
      ),
    };
  }

  async create(dto: CreateBinDto) {
    const fill = dto.fillLevelPercent ?? 0;

    const bin = this.binsRepository.create({
      ...dto,
      status:
        dto.status === 'maintenance'
          ? 'maintenance'
          : fill >= 90
            ? 'full'
            : 'active',
    });

    const savedBin = await this.binsRepository.save(bin);
    return this.addCapacityInfo(savedBin);
  }

  async findAll() {
    const bins = await this.binsRepository.find({
      order: { createdAt: 'DESC' },
    });

    return bins.map((bin) => this.addCapacityInfo(bin));
  }

  async findOne(id: number) {
    const bin = await this.binsRepository.findOneBy({ id });

    if (!bin) {
      throw new NotFoundException(`Bin ${id} was not found`);
    }

    return this.addCapacityInfo(bin);
  }

  async update(id: number, dto: UpdateBinDto) {
    const bin = await this.binsRepository.findOneBy({ id });

    if (!bin) {
      throw new NotFoundException(`Bin ${id} was not found`);
    }

    Object.assign(bin, dto);

    const fill = bin.fillLevelPercent ?? 0;

    // Maintenance is manual. Otherwise status follows the fill level.
    bin.status =
      bin.status === 'maintenance'
        ? 'maintenance'
        : fill >= 90
          ? 'full'
          : 'active';

    const savedBin = await this.binsRepository.save(bin);
    return this.addCapacityInfo(savedBin);
  }

  async remove(id: number) {
    const bin = await this.binsRepository.findOneBy({ id });

    if (!bin) {
      throw new NotFoundException(`Bin ${id} was not found`);
    }

    await this.binsRepository.remove(bin);
    return { message: `Bin ${id} deleted` };
  }
}