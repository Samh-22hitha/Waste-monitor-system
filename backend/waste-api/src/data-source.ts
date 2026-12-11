import 'dotenv/config';
import { DataSource } from 'typeorm';
import { Bin } from './bins/entities/bin.entity';
import { Pickup } from './pickups/entities/pickup.entity';
import { WasteHandoff } from './pickups/entities/waste-handoff.entity';
import { Report } from './reports/entities/report.entity';
import { User } from './users/entities/user.entity';

export default new DataSource({
  type: 'postgres',
  url: process.env.DATABASE_URL,
  entities: [Report, Bin, User, Pickup, WasteHandoff],
  migrations: [__dirname + '/migrations/*{.ts,.js}'],
  synchronize: false,
});
