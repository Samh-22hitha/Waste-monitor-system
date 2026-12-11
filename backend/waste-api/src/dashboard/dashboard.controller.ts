import { Controller, Get } from '@nestjs/common';
import { Can } from '@nestjs/authorization';
import { WastePolicy } from '../auth/waste.policy';
import { DashboardService } from './dashboard.service';

@Controller('dashboard')
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get('summary')
  @Can(WastePolicy, 'readDashboard')
  getSummary() {
    return this.dashboardService.getSummary();
  }
}