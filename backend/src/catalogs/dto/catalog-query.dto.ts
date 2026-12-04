import { Transform } from 'class-transformer';
import { IsBoolean, IsEnum, IsOptional } from 'class-validator';
import { ProductCategory } from '../product-category.enum';

function parseBooleanQuery(value: unknown): unknown {
  if (value === 'true') {
    return true;
  }
  if (value === 'false') {
    return false;
  }
  return value;
}

export class CatalogActiveQueryDto {
  @IsOptional()
  @Transform(({ value }) => parseBooleanQuery(value))
  @IsBoolean()
  active?: boolean;
}

export class CatalogProductsQueryDto extends CatalogActiveQueryDto {
  @IsOptional()
  @IsEnum(ProductCategory)
  category?: ProductCategory;
}
