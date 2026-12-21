import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { OrganizationId } from '../../common/decorators/organization.decorator';
import { OrganizationGuard } from '../../common/guards/organization.guard';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { SalesService } from './sales.service';

@ApiTags('Sales')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, OrganizationGuard)
@Controller('sales')
export class SalesController {
  constructor(private sales: SalesService) {}
  @Get('orders')
  list(@OrganizationId() organizationId: string) {
    return this.sales.list(organizationId).then((data) => ({ success: true, data }));
  }
  @Post('orders')
  create(@OrganizationId() organizationId: string, @Body() dto: any) {
    return this.sales.create(organizationId, dto).then((data) => ({ success: true, message: 'Sales order created', data }));
  }
  @Post('orders/:id/status')
  status(@OrganizationId() organizationId: string, @Param('id') id: string, @Body('status') status: any) {
    return this.sales.transition(organizationId, id, status).then((data) => ({ success: true, data }));
  }
}
