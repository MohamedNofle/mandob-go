import { Module } from '@nestjs/common';
import { DriversController } from './drivers.controller';
import { DriversService } from './drivers.service';
import { RepresentativesController } from './representatives.controller';
import { RepresentativesService } from './representatives.service';

@Module({
  controllers: [RepresentativesController, DriversController],
  providers: [RepresentativesService, DriversService],
  exports: [RepresentativesService, DriversService],
})
export class WorkforceModule {}
