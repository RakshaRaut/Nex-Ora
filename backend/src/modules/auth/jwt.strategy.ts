import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { PrismaService } from '../../database/prisma.service';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(private prisma: PrismaService) {
    super({
      jwtFromRequest: ExtractJwt.fromExtractors([
        ExtractJwt.fromAuthHeaderAsBearerToken(),
      ]),
      secretOrKey: process.env.JWT_ACCESS_SECRET || 'development-access-secret-change-me',
      ignoreExpiration: false,
    });
  }

  async validate(payload: { sub: string; organizationId?: string }) {
    const user = await this.prisma.user.findUnique({ where: { id: payload.sub } });
    if (!user || !user.isActive) throw new UnauthorizedException('Session is no longer active');
    let organizationId = payload.organizationId;
    if (organizationId) {
      const membership = await this.prisma.organizationMembership.findUnique({
        where: { organizationId_userId: { organizationId, userId: user.id } },
        include: { role: { include: { permissions: { include: { permission: true } } } } },
      });
      if (!membership || !membership.isActive) throw new UnauthorizedException('Organization membership is invalid');
      return {
        id: user.id,
        email: user.email,
        name: user.name,
        organizationId,
        roleId: membership.roleId,
        permissions: membership.role?.permissions.map((p) => p.permission.name) || [],
      };
    }
    return { id: user.id, email: user.email, name: user.name };
  }
}
