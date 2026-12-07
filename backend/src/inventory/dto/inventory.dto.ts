import { Type } from 'class-transformer';
import { InventoryRollCategory } from '../inventory-roll-category.enum';
import {
  IsArray,
  IsBoolean,
  IsDateString,
  IsEnum,
  IsInt,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  Matches,
  Max,
  MaxLength,
  MinLength,
  Min,
  ValidateNested
} from 'class-validator';

export class InventoryRollLineDto {
  @IsInt()
  @IsPositive()
  rollId: number;

  @IsNumber({ maxDecimalPlaces: 3 })
  @IsPositive()
  @Max(999999999.999)
  weightKg: number;

  @IsInt()
  @IsPositive()
  @Max(2147483647)
  quantity: number;
}

export class InventorySupplyLineDto {
  @IsInt()
  @IsPositive()
  supplyId: number;

  @IsNumber({ maxDecimalPlaces: 3 })
  @IsPositive()
  @Max(999999999.999)
  quantity: number;
}

export class InventoryBagLineDto {
  @IsInt()
  @IsPositive()
  bagId: number;

  @IsInt()
  @IsPositive()
  @Max(2147483647)
  quantity: number;
}

export class CreateInventoryDto {
  @IsDateString()
  fecha: string;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => InventoryRollLineDto)
  rollLines?: InventoryRollLineDto[];

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => InventorySupplyLineDto)
  supplyLines?: InventorySupplyLineDto[];

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => InventoryBagLineDto)
  bagLines?: InventoryBagLineDto[];
}

export class UpdateInventoryDto {
  @IsOptional()
  @IsDateString()
  fecha?: string;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => InventoryRollLineDto)
  rollLines?: InventoryRollLineDto[];

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => InventorySupplyLineDto)
  supplyLines?: InventorySupplyLineDto[];

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => InventoryBagLineDto)
  bagLines?: InventoryBagLineDto[];
}

export class CreateInventoryRollDto {
  @IsString()
  @MinLength(1)
  @MaxLength(200)
  @Matches(/\S/)
  nombre: string;

  @IsInt()
  @Min(1)
  @Max(999)
  anchoCm: number;

  @IsEnum(InventoryRollCategory)
  category: InventoryRollCategory;

  @IsNumber({ maxDecimalPlaces: 3 })
  @Min(0)
  @Max(999999999.999)
  consumoPromedioSemanal: number;
}

export class UpdateInventoryRollDto {
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(200)
  @Matches(/\S/)
  nombre?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(999)
  anchoCm?: number;

  @IsOptional()
  @IsEnum(InventoryRollCategory)
  category?: InventoryRollCategory;

  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 3 })
  @Min(0)
  @Max(999999999.999)
  consumoPromedioSemanal?: number;

  @IsOptional()
  @IsBoolean()
  activo?: boolean;
}

export class CreateInventorySupplyDto {
  @IsString()
  @MinLength(1)
  @MaxLength(200)
  @Matches(/\S/)
  nombre: string;

  @IsString()
  @MinLength(1)
  @MaxLength(30)
  @Matches(/\S/)
  unidad: string;
}

export class UpdateInventorySupplyDto {
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(200)
  @Matches(/\S/)
  nombre?: string;

  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(30)
  @Matches(/\S/)
  unidad?: string;

  @IsOptional()
  @IsBoolean()
  activo?: boolean;
}
