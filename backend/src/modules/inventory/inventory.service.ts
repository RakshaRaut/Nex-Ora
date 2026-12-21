import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../database/prisma.service';
import { CreateProductDto, StockAdjustmentDto, StockTransferDto } from './dto/inventory.dto';

@Injectable()
export class InventoryService {
  constructor(private prisma: PrismaService) {}

  async createProduct(organizationId: string, dto: CreateProductDto) {
    return this.prisma.product.create({
      data: {
        organizationId,
        sku: dto.sku,
        name: dto.name,
        description: dto.description,
        unit: dto.unit || 'unit',
        purchasePrice: dto.purchasePrice ? new Prisma.Decimal(dto.purchasePrice) : new Prisma.Decimal(0),
        sellingPrice: dto.sellingPrice ? new Prisma.Decimal(dto.sellingPrice) : new Prisma.Decimal(0),
        reorderLevel: dto.reorderLevel ? new Prisma.Decimal(dto.reorderLevel) : new Prisma.Decimal(0),
        categoryId: dto.categoryId,
      },
    });
  }

  async listProducts(organizationId: string, page = 1, limit = 20) {
    const where = { organizationId, isActive: true };
    const [data, total] = await this.prisma.$transaction([
      this.prisma.product.findMany({ where, skip: (page - 1) * limit, take: limit, include: { stocks: true }, orderBy: { name: 'asc' } }),
      this.prisma.product.count({ where }),
    ]);
    return { data, meta: { page, limit, total, totalPages: Math.ceil(total / limit) } };
  }

  async adjustStock(organizationId: string, dto: StockAdjustmentDto, userId?: string) {
    const quantity = new Prisma.Decimal(dto.quantity);
    if (quantity.isZero()) throw new BadRequestException('Adjustment quantity cannot be zero');

    return this.prisma.$transaction(async (tx) => {
      const product = await tx.product.findFirst({ where: { id: dto.productId, organizationId, isActive: true } });
      if (!product) throw new NotFoundException('Product not found');
      const warehouse = await tx.warehouse.findFirst({ where: { id: dto.warehouseId, organizationId, isActive: true } });
      if (!warehouse) throw new NotFoundException('Warehouse not found');

      const stock = await tx.stock.findUnique({
        where: { warehouseId_productId: { warehouseId: dto.warehouseId, productId: dto.productId } },
      });
      const current = stock?.onHand || new Prisma.Decimal(0);
      const next = current.plus(quantity);
      if (next.isNegative()) throw new BadRequestException('Stock cannot become negative');

      let updated;
      if (stock) {
        updated = await tx.stock.update({
          where: { id: stock.id },
          data: { onHand: next, version: { increment: 1 } },
        });
      } else {
        if (quantity.isNegative()) throw new BadRequestException('Stock cannot become negative');
        updated = await tx.stock.create({
          data: { warehouseId: dto.warehouseId, productId: dto.productId, onHand: quantity },
        });
      }
      await tx.stockMovement.create({
        data: {
          productId: dto.productId,
          warehouseId: dto.warehouseId,
          quantity,
          type: dto.type,
          referenceType: 'StockAdjustment',
          referenceId: updated.id,
          createdById: userId,
        },
      });
      return updated;
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
  }

  async listStock(organizationId: string) {
    return this.prisma.stock.findMany({
      where: { warehouse: { organizationId }, product: { organizationId } },
      include: { warehouse: true, product: true },
      orderBy: { updatedAt: 'desc' },
    });
  }

  async listMovements(organizationId: string) {
    return this.prisma.stockMovement.findMany({
      where: { product: { organizationId } },
      include: { product: true },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
  }

  async createTransfer(organizationId: string, dto: StockTransferDto) {
    if (dto.sourceId === dto.destinationId) throw new BadRequestException('Source and destination must differ');
    return this.prisma.$transaction(async (tx) => {
      const source = await tx.warehouse.findFirst({ where: { id: dto.sourceId, organizationId } });
      const destination = await tx.warehouse.findFirst({ where: { id: dto.destinationId, organizationId } });
      if (!source || !destination) throw new NotFoundException('Warehouse not found');
      if (!dto.items?.length) throw new BadRequestException('At least one transfer item is required');

      for (const item of dto.items) {
        const quantity = new Prisma.Decimal(item.quantity);
        if (quantity.isNegative() || quantity.isZero()) throw new BadRequestException('Transfer quantities must be positive');
        const stock = await tx.stock.findUnique({
          where: { warehouseId_productId: { warehouseId: dto.sourceId, productId: item.productId } },
        });
        const available = (stock?.onHand || new Prisma.Decimal(0)).minus(stock?.reserved || new Prisma.Decimal(0));
        if (available.lessThan(quantity)) throw new BadRequestException('Insufficient available stock');
      }

      return tx.stockTransfer.create({
        data: {
          organizationId,
          sourceId: dto.sourceId,
          destinationId: dto.destinationId,
          status: 'REQUESTED',
          items: { create: dto.items.map((item) => ({ productId: item.productId, quantity: new Prisma.Decimal(item.quantity) })) },
        },
        include: { items: true },
      });
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
  }
}
