import { PartialType } from '@nestjs/mapped-types';
import { IsIn, IsOptional } from 'class-validator';
import { CreatePickupDto } from './create-pickup.dto';

export class UpdatePickupDto extends PartialType(CreatePickupDto) {
  @IsOptional()
  @IsIn(['scheduled', 'in_progress', 'completed', 'missed', 'cancelled'])
  status?: string;
}
