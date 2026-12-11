import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import type { AuthUser } from '../users/users.service';
import { WastePolicy } from '../auth/waste.policy';
import { CreatePickupDto } from './dto/create-pickup.dto';
import { QueryPickupsDto } from './dto/query-pickups.dto';
import { ConfirmHandoffDto, RecordHandoffDto } from './dto/record-handoff.dto';
import { UpdatePickupDto } from './dto/update-pickup.dto';
import { PickupsService } from './pickups.service';

@Controller('pickups')
export class PickupsController {
  constructor(private readonly pickupsService: PickupsService) {}

  @Post()
  @Can(WastePolicy, 'managePickups')
  create(@Body() dto: CreatePickupDto) {
    return this.pickupsService.create(dto);
  }

  @Get()
  @Can(WastePolicy, 'readPickups')
  findAll(@CurrentUser() user: AuthUser, @Query() query: QueryPickupsDto) {
    return this.pickupsService.findAll(user, query);
  }

  @Get(':id')
  @Can(WastePolicy, 'readPickups')
  findOne(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: AuthUser,
  ) {
    return this.pickupsService.findOne(id, user);
  }

  @Patch(':id')
  @Can(WastePolicy, 'updatePickup')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdatePickupDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.pickupsService.update(id, dto, user);
  }

  @Get(':id/handoff')
  @Can(WastePolicy, 'readPickups')
  getHandoff(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: AuthUser,
  ) {
    return this.pickupsService.getHandoff(id, user);
  }

  @Post(':id/handoff')
  @Can(WastePolicy, 'recordHandoff')
  recordHandoff(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: RecordHandoffDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.pickupsService.recordHandoff(id, dto, user);
  }

  @Put(':id/handoff')
  @Can(WastePolicy, 'recordHandoff')
  upsertHandoff(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: RecordHandoffDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.pickupsService.recordHandoff(id, dto, user);
  }

  @Patch(':id/handoff/confirm')
  @Can(WastePolicy, 'recordHandoff')
  confirmHandoff(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: ConfirmHandoffDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.pickupsService.confirmHandoff(id, dto, user);
  }

  @Delete(':id')
  @Can(WastePolicy, 'managePickups')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.pickupsService.remove(id);
  }
}
