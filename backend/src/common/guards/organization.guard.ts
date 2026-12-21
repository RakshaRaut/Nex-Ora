import { CanActivate, ExecutionContext, Injectable, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';

@Injectable()
export class OrganizationGuard implements CanActivate {
  constructor(private prisma: PrismaService) {}

  async canActivate(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest();
    const organizationId = request.headers['x-organization-id'] || request.user?.organizationId;
    if (!organizationId) throw new ForbiddenException('An active organization is required');
    if (request.user?.organizationId && request.user.organizationId !== organizationId) {
      throw new ForbiddenException('Cross-organization access is not allowed');
    }
    const membership = await this.prisma.organizationMembership.findUnique({
      where: { organizationId_userId: { organizationId, userId: request.user.id } },
    });
    if (!membership || !membership.isActive) throw new ForbiddenException('Organization membership is required');
    request.organizationId = organizationId;
    return true;
  }
}
