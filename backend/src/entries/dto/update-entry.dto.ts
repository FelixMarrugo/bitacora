import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsDateString,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  Matches,
  Max,
  MaxLength,
  MinLength,
  ValidateNested
} from 'class-validator';

class UpdateEntryProductDto {
  @IsString()
  @MinLength(1)
  @Matches(/\S/)
  producto: string;

  @IsNumber({ maxDecimalPlaces: 3 })
  @Max(999999999.999)
  @IsPositive()
  cantidad: number;
}

export class UpdateEntryDto {
  @IsOptional()
  @IsDateString()
  fecha?: string;

  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(200)
  @Matches(/\S/)
  proveedor?: string;

  @IsOptional()
  @IsString()
  @MaxLength(30)
  proveedorNit?: string;

  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(200)
  @Matches(/\S/)
  producto?: string;

  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 3 })
  @Max(999999999.999)
  @IsPositive()
  cantidad?: number;

  @IsOptional()
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => UpdateEntryProductDto)
  productos?: UpdateEntryProductDto[];

  @IsOptional()
  @IsString()
  @Matches(/^(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/)
  @MaxLength(8)
  hora?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  ordenCompra?: string;

  @IsOptional()
  @IsBoolean()
  yaIngresadoErp?: boolean;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  consecutivoErp?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  numeroFacturas?: string | null;

  @IsOptional()
  @IsString()
  observaciones?: string;
}
