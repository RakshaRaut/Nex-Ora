import { BadRequestException, ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as argon2 from 'argon2';
import { createHash, randomBytes } from 'crypto';
import { PrismaService } from '../../database/prisma.service';
import { LoginDto, RegisterDto } from './dto/auth.dto';

@Injectable()
export class AuthService {
  constructor(private prisma: PrismaService, private jwt: JwtService) {}

  private hashToken(token: string) {
    return createHash('sha256').update(token).digest('hex');
  }

  async register(dto: RegisterDto) {
    const exists = await this.prisma.user.findUnique({ where: { email: dto.email.toLowerCase() } });
    if (exists) throw new ConflictException('An account already exists for this email');

    const slug = (dto.organizationSlug || dto.organizationName)
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    const slugExists = await this.prisma.organization.findUnique({ where: { slug } });
    if (slugExists) throw new ConflictException('Organization slug is already in use');

    const passwordHash = await argon2.hash(dto.password);
    const result = await this.prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: { name: dto.name, email: dto.email.toLowerCase(), passwordHash },
      });
      const organization = await tx.organization.create({
        data: {
          name: dto.organizationName,
          slug,
          currency: dto.currency || 'USD',
          country: dto.country,
        },
      });
      const permissionNames = ['*'];
      let role = await tx.role.findUnique({ where: { name: 'Organization Admin' } });
      if (!role) {
        role = await tx.role.create({ data: { name: 'Organization Admin', isSystem: true } });
        await tx.permission.createMany({
          data: permissionNames.map((name) => ({ name })),
          skipDuplicates: true,
        });
        const wildcard = await tx.permission.findUnique({ where: { name: '*' } });
        if (wildcard) {
          await tx.rolePermission.create({ data: { roleId: role.id, permissionId: wildcard.id } });
        }
      }
      await tx.organizationMembership.create({
        data: { organizationId: organization.id, userId: user.id, roleId: role.id },
      });
      await tx.auditLog.create({
        data: {
          organizationId: organization.id,
          userId: user.id,
          action: 'organization.registered',
          resourceType: 'Organization',
          resourceId: organization.id,
        },
      });
      return { user, organization };
    });

    return this.issueSession(result.user.id, result.organization.id);
  }

  async login(dto: LoginDto) {
    const user = await this.prisma.user.findUnique({ where: { email: dto.email.toLowerCase() } });
    if (!user || !user.isActive || !(await argon2.verify(user.passwordHash, dto.password))) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const memberships = await this.prisma.organizationMembership.findMany({
      where: { userId: user.id, isActive: true },
      include: { organization: true },
    });
    if (!memberships.length) throw new BadRequestException('User does not belong to an organization');
    const membership = dto.organizationId
      ? memberships.find((item) => item.organizationId === dto.organizationId)
      : memberships[0];
    if (!membership) throw new UnauthorizedException('Organization membership is invalid');
    return this.issueSession(user.id, membership.organizationId);
  }

  private async issueSession(userId: string, organizationId: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new UnauthorizedException();
    const accessToken = await this.jwt.signAsync(
      { sub: user.id, organizationId },
      { secret: process.env.JWT_ACCESS_SECRET || 'development-access-secret-change-me', expiresIn: '15m' },
    );
    const rawRefresh = randomBytes(48).toString('hex');
    await this.prisma.refreshToken.create({
      data: {
        userId,
        tokenHash: this.hashToken(rawRefresh),
        expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      },
    });
    return {
      accessToken,
      refreshToken: rawRefresh,
      user: { id: user.id, name: user.name, email: user.email },
      organizationId,
    };
  }

  async refresh(rawRefresh: string) {
    if (!rawRefresh) throw new UnauthorizedException('Refresh token is required');
    const token = await this.prisma.refreshToken.findUnique({ where: { tokenHash: this.hashToken(rawRefresh) } });
    if (!token || token.revokedAt || token.expiresAt < new Date()) throw new UnauthorizedException('Refresh token is invalid');
    const membership = await this.prisma.organizationMembership.findFirst({ where: { userId: token.userId, isActive: true } });
    if (!membership) throw new UnauthorizedException('Organization membership is invalid');
    await this.prisma.refreshToken.update({ where: { id: token.id }, data: { revokedAt: new Date() } });
    return this.issueSession(token.userId, membership.organizationId);
  }

  async logout(rawRefresh: string) {
    if (rawRefresh) {
      await this.prisma.refreshToken.updateMany({
        where: { tokenHash: this.hashToken(rawRefresh), revokedAt: null },
        data: { revokedAt: new Date() },
      });
    }
  }

  async me(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { memberships: { include: { organization: true, role: true }, where: { isActive: true } } },
    });
    if (!user) throw new UnauthorizedException();
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      organizations: user.memberships.map((membership) => ({
        id: membership.organization.id,
        name: membership.organization.name,
        role: membership.role?.name,
      })),
    };
  }
}
