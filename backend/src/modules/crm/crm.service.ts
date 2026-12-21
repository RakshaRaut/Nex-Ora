import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../database/prisma.service';

@Injectable()
export class CrmService {
  constructor(private prisma: PrismaService) {}
  customers(organizationId: string) {
    return this.prisma.customer.findMany({ where: { organizationId }, orderBy: { name: 'asc' } });
  }
  createCustomer(organizationId: string, dto: { name: string; company?: string; email?: string; phone?: string }) {
    return this.prisma.customer.create({ data: { organizationId, ...dto } });
  }
  leads(organizationId: string) {
    return this.prisma.lead.findMany({ where: { organizationId }, orderBy: { createdAt: 'desc' } });
  }
  createLead(organizationId: string, dto: { name: string; company?: string; email?: string; value?: string; stage?: any; ownerId?: string }) {
    return this.prisma.lead.create({
      data: {
        organizationId,
        name: dto.name,
        company: dto.company,
        email: dto.email,
        value: dto.value ? new Prisma.Decimal(dto.value) : new Prisma.Decimal(0),
        stage: dto.stage || 'NEW',
        ownerId: dto.ownerId,
      },
    });
  }
  async convertLead(organizationId: string, id: string) {
    return this.prisma.$transaction(async (tx) => {
      const lead = await tx.lead.findFirst({ where: { id, organizationId } });
      if (!lead) throw new NotFoundException('Lead not found');
      if (lead.convertedCustomerId) throw new BadRequestException('Lead has already been converted');
      const customer = await tx.customer.create({
        data: { organizationId, name: lead.name, company: lead.company, email: lead.email },
      });
      await tx.lead.update({ where: { id }, data: { convertedCustomerId: customer.id, stage: 'WON' } });
      return customer;
    });
  }
}
