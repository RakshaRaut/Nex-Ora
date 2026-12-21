import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { OrganizationId } from '../../common/decorators/organization.decorator';
import { OrganizationGuard } from '../../common/guards/organization.guard';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { HrService } from './hr.service';

@ApiTags('Human Resources')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, OrganizationGuard)
@Controller('hr')
export class HrController {
  constructor(private hr: HrService) {}
  @Get('employees') list(@OrganizationId() organizationId: string) { return this.hr.list(organizationId).then((data) => ({ success: true, data })); }
  @Post('employees') create(@OrganizationId() organizationId: string, @Body() dto: any) { return this.hr.create(organizationId, dto).then((data) => ({ success: true, data })); }
  @Get('employees/:id') get(@OrganizationId() organizationId: string, @Param('id') id: string) { return this.hr.get(organizationId, id).then((data) => ({ success: true, data })); }
  @Patch('employees/:id') update(@OrganizationId() organizationId: string, @Param('id') id: string, @Body() dto: any) { return this.hr.update(organizationId, id, dto).then((data) => ({ success: true, data })); }
  @Delete('employees/:id') remove(@OrganizationId() organizationId: string, @Param('id') id: string) { return this.hr.remove(organizationId, id).then((data) => ({ success: true, data })); }
  @Post('attendance') attendance(@OrganizationId() organizationId: string, @Body() dto: any) { return this.hr.attendance(organizationId, dto).then((data) => ({ success: true, data })); }
}
