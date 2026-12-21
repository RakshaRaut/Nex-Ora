import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../database/prisma.service';

@Injectable()
export class ProcurementService {
  constructor(private prisma: PrismaService) {}

  async list(organizationId: string) {
    return this.prisma.purchaseOrder.findMany({
      where: { organizationId },
      include: { supplier: true, items: { include: { product: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  async create(organizationId: string, dto: { supplierId: string; items: Array<{ productId: string; quantity: string; unitPrice: string }> }) {
    if (!dto.items?.length) throw new BadRequestException('Purchase order requires at least one item');
    const supplier = await this.prisma.supplier.findFirst({ where: { id: dto.supplierId, organizationId, isActive: true } });
    if (!supplier) throw new NotFoundException('Supplier not found');
    const subtotal = dto.items.reduce(
      (sum, item) => sum.plus(new Prisma.Decimal(item.quantity).times(new Prisma.Decimal(item.unitPrice))),
      new Prisma.Decimal(0),
    );
    const reference = `PO-${Date.now().toString(36).toUpperCase()}`;
    return this.prisma.purchaseOrder.create({
      data: {
        organizationId,
        supplierId: dto.supplierId,
        reference,
        subtotal,
        total: subtotal,
        items: {
          create: dto.items.map((item) => ({
            productId: item.productId,
            quantity: new Prisma.Decimal(item.quantity),
            unitPrice: new Prisma.Decimal(item.unitPrice),
            lineTotal: new Prisma.Decimal(item.quantity).times(new Prisma.Decimal(item.unitPrice)),
          })),
        },
      },
      include: { supplier: true, items: true },
    });
  }

  async transition(organizationId: string, id: string, status: 'APPROVED' | 'SUBMITTED' | 'CANCELLED') {
    const order = await this.prisma.purchaseOrder.findFirst({ where: { id, organizationId } });
    if (!order) throw new NotFoundException('Purchase order not found');
    if (order.status === 'RECEIVED' || order.status === 'CLOSED') throw new BadRequestException('Closed purchase orders cannot be changed');
    return this.prisma.purchaseOrder.update({ where: { id }, data: { status } });
  }
}
