import { Transform } from 'class-transformer';
import { IsIn, IsOptional } from 'class-validator';

const emptyToUndefined = ({ value }: { value: unknown }) =>
  value === '' || value === null ? undefined : value;

export class QueryUsersDto {
  @IsOptional()
  @Transform(emptyToUndefined)
  @IsIn(['resident', 'collector', 'admin'])
  role?: 'resident' | 'collector' | 'admin';
}
