import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../database/prisma.service';

@Injectable()
export class SalesService {
  constructor(private prisma: PrismaService) {}

  async list(organizationId: string) {
    return this.prisma.salesOrder.findMany({
      where: { organizationId },
      include: { customer: true, items: { include: { product: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  async create(organizationId: string, dto: { customerId: string; items: Array<{ productId: string; quantity: string; unitPrice?: string }> }) {
    if (!dto.items?.length) throw new BadRequestException('Sales order requires at least one item');
    const customer = await this.prisma.customer.findFirst({ where: { id: dto.customerId, organizationId } });
    if (!customer) throw new NotFoundException('Customer not found');
    const items: Array<{
      productId: string;
      quantity: Prisma.Decimal;
      unitPrice: Prisma.Decimal;
      lineTotal: Prisma.Decimal;
    }> = [];
    let subtotal = new Prisma.Decimal(0);
    for (const item of dto.items) {
      const product = await this.prisma.product.findFirst({ where: { id: item.productId, organizationId, isActive: true } });
      if (!product) throw new NotFoundException(`Product ${item.productId} not found`);
      const unitPrice = item.unitPrice ? new Prisma.Decimal(item.unitPrice) : product.sellingPrice;
      const quantity = new Prisma.Decimal(item.quantity);
      if (quantity.isNegative() || quantity.isZero()) throw new BadRequestException('Sales quantities must be positive');
      const lineTotal = quantity.times(unitPrice);
      subtotal = subtotal.plus(lineTotal);
      items.push({ productId: product.id, quantity, unitPrice, lineTotal });
    }
    const reference = `SO-${Date.now().toString(36).toUpperCase()}`;
    return this.prisma.salesOrder.create({
      data: { organizationId, customerId: dto.customerId, reference, subtotal, total: subtotal, items: { create: items } },
      include: { customer: true, items: true },
    });
  }

  async transition(organizationId: string, id: string, status: 'CONFIRMED' | 'PROCESSING' | 'SHIPPED' | 'DELIVERED' | 'COMPLETED' | 'CANCELLED') {
    const order = await this.prisma.salesOrder.findFirst({ where: { id, organizationId } });
    if (!order) throw new NotFoundException('Sales order not found');
    if (order.status === 'COMPLETED' || order.status === 'CANCELLED') throw new BadRequestException('Terminal sales orders cannot be changed');
    return this.prisma.salesOrder.update({ where: { id }, data: { status } });
  }
}
