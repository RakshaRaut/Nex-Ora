import { IsDecimal, IsInt, IsOptional, IsString, Min } from 'class-validator';

export class CreateProductDto {
  @IsString() sku: string;
  @IsString() name: string;
  @IsOptional() @IsString() description?: string;
  @IsOptional() @IsString() unit?: string;
  @IsOptional() @IsDecimal() purchasePrice?: string;
  @IsOptional() @IsDecimal() sellingPrice?: string;
  @IsOptional() @IsDecimal() reorderLevel?: string;
  @IsOptional() @IsString() categoryId?: string;
}

export class StockAdjustmentDto {
  @IsString() productId: string;
  @IsString() warehouseId: string;
  @IsDecimal() quantity: string;
  @IsString() type: 'ADJUSTMENT' | 'RETURN';
  @IsOptional() @IsString() reason?: string;
}

export class StockTransferDto {
  @IsString() sourceId: string;
  @IsString() destinationId: string;
  @IsOptional() @IsString() status?: string;
  items: Array<{ productId: string; quantity: string }>;
}
