import { Module } from '@nestjs/common';
import { CrmController } from './crm.controller';
import { CrmService } from './crm.service';
import { OrganizationGuard } from '../../common/guards/organization.guard';

@Module({ controllers: [CrmController], providers: [CrmService, OrganizationGuard], exports: [CrmService] })
export class CrmModule {}
