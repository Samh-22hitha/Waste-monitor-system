import { Controller, Get } from '@nestjs/common';
import { Can } from '@nestjs/authorization';
import { WastePolicy } from '../auth/waste.policy';
import { AlertsService } from './alerts.service';

@Controller('alerts')
export class AlertsController {
  constructor(private readonly alertsService: AlertsService) {}

  @Get()
  @Can(WastePolicy, 'readAlerts')
  findAll() {
    return this.alertsService.findAll();
  }
}