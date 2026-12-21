import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';

@Injectable()
export class NotificationsService {
  constructor(private prisma: PrismaService) {}
  list(organizationId: string, userId: string) {
    return this.prisma.notification.findMany({
      where: { organizationId, OR: [{ userId }, { userId: null }] },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
  }
  markRead(organizationId: string, userId: string, id: string) {
    return this.prisma.notification.updateMany({
      where: { id, organizationId, OR: [{ userId }, { userId: null }] },
      data: { readAt: new Date() },
    });
  }
  markAllRead(organizationId: string, userId: string) {
    return this.prisma.notification.updateMany({
      where: { organizationId, readAt: null, OR: [{ userId }, { userId: null }] },
      data: { readAt: new Date() },
    });
  }
  unreadCount(organizationId: string, userId: string) {
    return this.prisma.notification.count({
      where: { organizationId, readAt: null, OR: [{ userId }, { userId: null }] },
    });
  }
}
