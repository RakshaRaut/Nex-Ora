import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { OrganizationId } from '../../common/decorators/organization.decorator';
import { OrganizationGuard } from '../../common/guards/organization.guard';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { ProcurementService } from './procurement.service';

@ApiTags('Procurement')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, OrganizationGuard)
@Controller('procurement')
export class ProcurementController {
  constructor(private procurement: ProcurementService) {}

  @Get('purchase-orders')
  list(@OrganizationId() organizationId: string) {
    return this.procurement.list(organizationId).then((data) => ({ success: true, data }));
  }

  @Post('purchase-orders')
  create(@OrganizationId() organizationId: string, @Body() dto: any) {
    return this.procurement.create(organizationId, dto).then((data) => ({ success: true, message: 'Purchase order created', data }));
  }

  @Post('purchase-orders/:id/submit')
  submit(@OrganizationId() organizationId: string, @Param('id') id: string) {
    return this.procurement.transition(organizationId, id, 'SUBMITTED').then((data) => ({ success: true, data }));
  }

  @Post('purchase-orders/:id/approve')
  approve(@OrganizationId() organizationId: string, @Param('id') id: string) {
    return this.procurement.transition(organizationId, id, 'APPROVED').then((data) => ({ success: true, data }));
  }
}
