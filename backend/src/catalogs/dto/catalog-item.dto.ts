import {
  IsBoolean,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength
} from 'class-validator';
import { InventoryRollCategory } from '../../inventory/inventory-roll-category.enum';
import { ProductCategory } from '../product-category.enum';

export class CreateCatalogItemDto {
  @IsString()
  @MinLength(1)
  @MaxLength(200)
  @Matches(/\S/)
  nombre: string;

  @IsEnum(ProductCategory)
  category: ProductCategory;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(999)
  anchoCm?: number;

  @IsOptional()
  @IsEnum(InventoryRollCategory)
  rollCategory?: InventoryRollCategory;

  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(30)
  @Matches(/\S/)
  unidad?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(2147483647)
  cantidadPorPaquete?: number;
}

export class UpdateCatalogItemDto {
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(200)
  @Matches(/\S/)
  nombre?: string;

  @IsOptional()
  @IsEnum(ProductCategory)
  category?: ProductCategory;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(999)
  anchoCm?: number;

  @IsOptional()
  @IsEnum(InventoryRollCategory)
  rollCategory?: InventoryRollCategory;

  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(30)
  @Matches(/\S/)
  unidad?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(2147483647)
  cantidadPorPaquete?: number;

  @IsOptional()
  @IsBoolean()
  activo?: boolean;
}
