import { Module } from '@nestjs/common';
import { SalesController } from './sales.controller';
import { SalesService } from './sales.service';
import { OrganizationGuard } from '../../common/guards/organization.guard';

@Module({ controllers: [SalesController], providers: [SalesService, OrganizationGuard], exports: [SalesService] })
export class SalesModule {}
