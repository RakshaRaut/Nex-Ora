import { Module } from '@nestjs/common';
import { ProcurementController } from './procurement.controller';
import { ProcurementService } from './procurement.service';
import { OrganizationGuard } from '../../common/guards/organization.guard';

@Module({ controllers: [ProcurementController], providers: [ProcurementService, OrganizationGuard], exports: [ProcurementService] })
export class ProcurementModule {}
