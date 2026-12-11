import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToOne,
  PrimaryGeneratedColumn,
  type Relation,
  UpdateDateColumn,
} from 'typeorm';
import { Bin } from '../../bins/entities/bin.entity';
import { User } from '../../users/entities/user.entity';
import { WasteHandoff } from './waste-handoff.entity';

@Entity('pickups')
export class Pickup {
  @PrimaryGeneratedColumn()
  id!: number;

  @ManyToOne(() => Bin, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'bin_id' })
  bin!: Bin;

  @ManyToOne(() => User, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'collector_id' })
  collector!: User | null;

  @Column({ type: 'timestamptz' })
  scheduledAt!: Date;

  @Column({ type: 'varchar', length: 20, default: 'scheduled' })
  status!: string;

  @Column({ type: 'timestamptz', nullable: true })
  completedAt!: Date | null;

  @Column({ type: 'text', nullable: true })
  notes!: string | null;

  @OneToOne(() => WasteHandoff, (handoff) => handoff.pickup)
  handoff!: Relation<WasteHandoff> | null;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt!: Date;
}
