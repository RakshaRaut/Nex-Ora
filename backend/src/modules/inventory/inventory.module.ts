import { Module } from '@nestjs/common';
import { InventoryController } from './inventory.controller';
import { InventoryService } from './inventory.service';
import { OrganizationGuard } from '../../common/guards/organization.guard';

@Module({
  controllers: [InventoryController],
  providers: [InventoryService, OrganizationGuard],
  exports: [InventoryService],
})
export class InventoryModule {}
