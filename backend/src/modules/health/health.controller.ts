import { Controller, Get } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { PrismaService } from '../../database/prisma.service';

@ApiTags('Health')
@Controller('health')
export class HealthController {
  constructor(private prisma: PrismaService) {}

  @Get()
  async health() {
    await this.prisma.$queryRaw`SELECT 1`;
    return { success: true, data: { status: 'healthy', database: 'connected', timestamp: new Date().toISOString() } };
  }

  @Get('live')
  live() {
    return { success: true, data: { status: 'alive' } };
  }

  @Get('ready')
  async ready() {
    await this.prisma.$queryRaw`SELECT 1`;
    return { success: true, data: { status: 'ready' } };
  }
}
