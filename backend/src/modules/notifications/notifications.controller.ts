import { Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { OrganizationId } from '../../common/decorators/organization.decorator';
import { OrganizationGuard } from '../../common/guards/organization.guard';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { NotificationsService } from './notifications.service';

@ApiTags('Notifications')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, OrganizationGuard)
@Controller('notifications')
export class NotificationsController {
  constructor(private notifications: NotificationsService) {}
  @Get()
  list(@OrganizationId() organizationId: string, @CurrentUser() user: { id: string }) {
    return this.notifications.list(organizationId, user.id).then((data) => ({ success: true, data }));
  }
  @Get('unread-count')
  unread(@OrganizationId() organizationId: string, @CurrentUser() user: { id: string }) {
    return this.notifications.unreadCount(organizationId, user.id).then((count) => ({ success: true, data: { count } }));
  }
  @Post(':id/read')
  read(@OrganizationId() organizationId: string, @CurrentUser() user: { id: string }, @Param('id') id: string) {
    return this.notifications.markRead(organizationId, user.id, id).then((data) => ({ success: true, data }));
  }
  @Post('read-all')
  readAll(@OrganizationId() organizationId: string, @CurrentUser() user: { id: string }) {
    return this.notifications.markAllRead(organizationId, user.id).then((data) => ({ success: true, data }));
  }
}
