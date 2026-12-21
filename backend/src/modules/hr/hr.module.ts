import { Module } from '@nestjs/common';
import { HrController } from './hr.controller';
import { HrService } from './hr.service';
import { OrganizationGuard } from '../../common/guards/organization.guard';

@Module({ controllers: [HrController], providers: [HrService, OrganizationGuard], exports: [HrService] })
export class HrModule {}
