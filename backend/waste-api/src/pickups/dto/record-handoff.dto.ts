import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsDateString,
  IsIn,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  Matches,
  MaxLength,
} from 'class-validator';

export class RecordHandoffDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  receivingFacility!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  materialType!: string;

  @Type(() => Number)
  @IsNumber()
  @IsPositive()
  quantity!: number;

  @IsOptional()
  @IsIn(['kg', 'tons', 'liters'])
  unit?: 'kg' | 'tons' | 'liters';

  @IsOptional()
  @IsDateString()
  handoffAt?: string;

  @IsOptional()
  @IsBoolean()
  confirmed?: boolean;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  confirmationReference?: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  notes?: string;

  @IsOptional()
  @IsString()
  @MaxLength(1_500_000)
  @Matches(/^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/i, {
    message: 'photoDataUrl must be a base64-encoded image data URL',
  })
  photoDataUrl?: string;
}

export class ConfirmHandoffDto {
  @IsOptional()
  @IsString()
  @MaxLength(120)
  confirmationReference?: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  notes?: string;

  @IsOptional()
  @IsString()
  @MaxLength(1_500_000)
  @Matches(/^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/i, {
    message: 'photoDataUrl must be a base64-encoded image data URL',
  })
  photoDataUrl?: string;
}
