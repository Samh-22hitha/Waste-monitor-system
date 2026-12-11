import { PartialType } from '@nestjs/mapped-types';
import { IsIn, IsOptional } from 'class-validator';
import { CreateReportDto } from './create-report.dto';

export class UpdateReportDto extends PartialType(CreateReportDto) {
  @IsOptional()
  @IsIn(['new', 'in_progress', 'resolved', 'rejected'])
  status?: 'new' | 'in_progress' | 'resolved' | 'rejected';
}
