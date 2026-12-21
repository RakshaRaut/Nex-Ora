import { Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { OrganizationsService } from './organizations.service';

@ApiTags('Organizations')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('organizations')
export class OrganizationsController {
  constructor(private organizations: OrganizationsService) {}

  @Get()
  async list(@CurrentUser() user: { id: string }) {
    return { success: true, data: await this.organizations.listForUser(user.id) };
  }

  @Get(':id')
  async get(@Param('id') id: string) {
    return { success: true, data: await this.organizations.get(id) };
  }

  @Post(':id/switch')
  async switch(@Param('id') id: string, @CurrentUser() user: { id: string }) {
    return { success: true, data: await this.organizations.switchOrganization(user.id, id) };
  }
}
