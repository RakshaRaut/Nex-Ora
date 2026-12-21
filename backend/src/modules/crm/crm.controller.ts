import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { OrganizationId } from '../../common/decorators/organization.decorator';
import { OrganizationGuard } from '../../common/guards/organization.guard';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CrmService } from './crm.service';

@ApiTags('CRM')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, OrganizationGuard)
@Controller('crm')
export class CrmController {
  constructor(private crm: CrmService) {}
  @Get('customers') customers(@OrganizationId() organizationId: string) { return this.crm.customers(organizationId).then((data) => ({ success: true, data })); }
  @Post('customers') createCustomer(@OrganizationId() organizationId: string, @Body() dto: any) { return this.crm.createCustomer(organizationId, dto).then((data) => ({ success: true, data })); }
  @Get('leads') leads(@OrganizationId() organizationId: string) { return this.crm.leads(organizationId).then((data) => ({ success: true, data })); }
  @Post('leads') createLead(@OrganizationId() organizationId: string, @Body() dto: any) { return this.crm.createLead(organizationId, dto).then((data) => ({ success: true, data })); }
  @Post('leads/:id/convert') convert(@OrganizationId() organizationId: string, @Param('id') id: string) { return this.crm.convertLead(organizationId, id).then((data) => ({ success: true, data })); }
}
