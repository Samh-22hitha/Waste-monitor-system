import {
  IsDateString,
  IsInt,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';

export class CreatePickupDto {
  @IsInt()
  @Min(1)
  binId!: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  collectorId?: number;

  @IsDateString()
  scheduledAt!: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  notes?: string;
}