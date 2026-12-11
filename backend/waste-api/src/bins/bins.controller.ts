import { Controller, Get, Post, Body, Patch, Param, Delete } from '@nestjs/common';
import { BinsService } from './bins.service';
import { CreateBinDto } from './dto/create-bin.dto';
import { UpdateBinDto } from './dto/update-bin.dto';
import { Can } from '@nestjs/authorization';
import { WastePolicy } from '../auth/waste.policy';

@Controller('bins')
export class BinsController {
  constructor(private readonly binsService: BinsService) {}

  @Post()
  @Can(WastePolicy, 'manageBins')
  create(@Body() createBinDto: CreateBinDto) {
    return this.binsService.create(createBinDto);
  }

  @Get()
  @Can(WastePolicy, 'readBins')
  findAll() {
    return this.binsService.findAll();
  }

  @Get(':id')
  @Can(WastePolicy, 'readBins')
  findOne(@Param('id') id: string) {
    return this.binsService.findOne(+id);
  }

  @Patch(':id')
  @Can(WastePolicy, 'manageBins')
  update(@Param('id') id: string, @Body() updateBinDto: UpdateBinDto) {
    return this.binsService.update(+id, updateBinDto);
  }

  @Delete(':id')
  @Can(WastePolicy, 'manageBins')
  remove(@Param('id') id: string) {
    return this.binsService.remove(+id);
  }
}
