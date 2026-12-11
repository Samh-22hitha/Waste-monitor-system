import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Bin } from '../bins/entities/bin.entity';
import { User } from '../users/entities/user.entity';
import { Pickup } from './entities/pickup.entity';
import { WasteHandoff } from './entities/waste-handoff.entity';
import { PickupsController } from './pickups.controller';
import { PickupsService } from './pickups.service';

@Module({
  imports: [TypeOrmModule.forFeature([Pickup, Bin, User, WasteHandoff])],
  controllers: [PickupsController],
  providers: [PickupsService],
})
export class PickupsModule { }
