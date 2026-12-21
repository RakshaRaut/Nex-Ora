import { Module } from '@nestjs/common';
import { NotificationsController } from './notifications.controller';
import { NotificationsService } from './notifications.service';
import { OrganizationGuard } from '../../common/guards/organization.guard';

@Module({ controllers: [NotificationsController], providers: [NotificationsService, OrganizationGuard], exports: [NotificationsService] })
export class NotificationsModule {}
