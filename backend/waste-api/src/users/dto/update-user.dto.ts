import { IsIn } from 'class-validator';

export class UpdateUserRoleDto {
  @IsIn(['resident', 'collector', 'admin'])
  role!: 'resident' | 'collector' | 'admin';
}
