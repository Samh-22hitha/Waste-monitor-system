import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Bin } from '../bins/entities/bin.entity';
import { Pickup } from '../pickups/entities/pickup.entity';
import { AlertsService } from './alerts.service';
import { AlertsController } from './alerts.controller';

@Module({
  imports: [TypeOrmModule.forFeature([Bin, Pickup])],
  providers: [AlertsService],
  exports: [AlertsService],
  controllers: [AlertsController],
})
export class AlertsModule {}