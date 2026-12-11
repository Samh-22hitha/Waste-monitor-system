import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Bin } from '../bins/entities/bin.entity';
import { Pickup } from '../pickups/entities/pickup.entity';
import { Report } from '../reports/entities/report.entity';
import { DashboardService } from './dashboard.service';
import { DashboardController } from './dashboard.controller';

@Module({
  imports: [TypeOrmModule.forFeature([Bin, Pickup, Report])],
  providers: [DashboardService],
  controllers: [DashboardController],
})
export class DashboardModule {}