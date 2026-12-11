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
import { User } from '../../users/entities/user.entity';
import { Pickup } from './pickup.entity';

@Entity('waste_handoffs')
export class WasteHandoff {
  @PrimaryGeneratedColumn()
  id!: number;

  @OneToOne(() => Pickup, (pickup) => pickup.handoff, {
    nullable: false,
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'pickup_id' })
  pickup!: Relation<Pickup>;

  @Column({ name: 'receiving_facility', type: 'varchar', length: 200 })
  receivingFacility!: string;

  @Column({ name: 'material_type', type: 'varchar', length: 100 })
  materialType!: string;

  @Column({ type: 'double precision' })
  quantity!: number;

  @Column({ type: 'varchar', length: 20, default: 'kg' })
  unit!: string;

  @Column({ name: 'handoff_at', type: 'timestamptz' })
  handoffAt!: Date;

  @Column({ type: 'boolean', default: false })
  confirmed!: boolean;

  @Column({
    name: 'confirmation_reference',
    type: 'varchar',
    length: 120,
    nullable: true,
  })
  confirmationReference!: string | null;

  @Column({ name: 'confirmed_at', type: 'timestamptz', nullable: true })
  confirmedAt!: Date | null;

  @Column({ type: 'text', nullable: true })
  notes!: string | null;

  @Column({ name: 'photo_data_url', type: 'text', nullable: true })
  photoDataUrl!: string | null;

  @ManyToOne(() => User, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'recorded_by_id' })
  recordedBy!: User | null;

  @ManyToOne(() => User, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'confirmed_by_id' })
  confirmedBy!: User | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;
}
