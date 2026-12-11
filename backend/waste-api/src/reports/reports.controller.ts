import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { WastePolicy } from '../auth/waste.policy';
import type { AuthUser } from '../users/users.service';
import { CreateReportDto } from './dto/create-report.dto';
import { QueryReportsDto } from './dto/query-reports.dto';
import { UpdateReportDto } from './dto/update-report.dto';
import { ReportsService } from './reports.service';

@Controller('reports')
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Post()
  @Can(WastePolicy, 'submitReport')
  create(
    @Body() createReportDto: CreateReportDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.reportsService.create(createReportDto, user);
  }

  @Get()
  @Can(WastePolicy, 'readReports')
  findAll(@Query() query: QueryReportsDto, @CurrentUser() user: AuthUser) {
    return this.reportsService.findAll(query, user);
  }

  @Get(':id')
  @Can(WastePolicy, 'readReports')
  findOne(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: AuthUser,
  ) {
    return this.reportsService.findOne(id, user);
  }

  @Patch(':id')
  @Can(WastePolicy, 'manageReports')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateReportDto: UpdateReportDto,
  ) {
    return this.reportsService.update(id, updateReportDto);
  }

  @Delete(':id')
  @Can(WastePolicy, 'manageReports')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.reportsService.remove(id);
  }
}
