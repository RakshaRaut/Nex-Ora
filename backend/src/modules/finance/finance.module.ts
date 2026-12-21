import { Module } from '@nestjs/common';
import { FinanceController } from './finance.controller';
import { FinanceService } from './finance.service';
import { OrganizationGuard } from '../../common/guards/organization.guard';

@Module({ controllers: [FinanceController], providers: [FinanceService, OrganizationGuard], exports: [FinanceService] })
export class FinanceModule {}
