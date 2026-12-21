import { Body, Controller, Get, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { OrganizationId } from '../../common/decorators/organization.decorator';
import { OrganizationGuard } from '../../common/guards/organization.guard';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CreateProductDto, StockAdjustmentDto, StockTransferDto } from './dto/inventory.dto';
import { InventoryService } from './inventory.service';

@ApiTags('Inventory')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, OrganizationGuard)
@Controller('inventory')
export class InventoryController {
  constructor(private inventory: InventoryService) {}

  @Get('products')
  async products(@OrganizationId() organizationId: string, @Query('page') page = '1', @Query('limit') limit = '20') {
    const result = await this.inventory.listProducts(organizationId, Number(page), Number(limit));
    return { success: true, data: result.data, meta: result.meta };
  }

  @Post('products')
  async createProduct(@OrganizationId() organizationId: string, @Body() dto: CreateProductDto) {
    return { success: true, message: 'Product created successfully', data: await this.inventory.createProduct(organizationId, dto) };
  }

  @Get('stock')
  async stock(@OrganizationId() organizationId: string) {
    return { success: true, data: await this.inventory.listStock(organizationId) };
  }

  @Post('adjustments')
  async adjust(@OrganizationId() organizationId: string, @CurrentUser() user: { id: string }, @Body() dto: StockAdjustmentDto) {
    return { success: true, message: 'Stock adjusted successfully', data: await this.inventory.adjustStock(organizationId, dto, user.id) };
  }

  @Get('movements')
  async movements(@OrganizationId() organizationId: string) {
    return { success: true, data: await this.inventory.listMovements(organizationId) };
  }

  @Post('transfers')
  async transfer(@OrganizationId() organizationId: string, @Body() dto: StockTransferDto) {
    return { success: true, message: 'Stock transfer requested', data: await this.inventory.createTransfer(organizationId, dto) };
  }
}
