import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource, EntityManager } from 'typeorm';
import { Product } from '../catalogs/product.entity';
import { ProductCategory } from '../catalogs/product-category.enum';
import { InventoryRollLine } from './inventory-roll-line.entity';
import { InventoryRoll } from './inventory-roll.entity';
import { InventorySupplyLine } from './inventory-supply-line.entity';
import { InventorySupply } from './inventory-supply.entity';

@Injectable()
export class UnifiedCatalogMigrationService implements OnApplicationBootstrap {
  private readonly logger = new Logger(UnifiedCatalogMigrationService.name);

  constructor(@InjectDataSource() private readonly dataSource: DataSource) {}

  async onApplicationBootstrap(): Promise<void> {
    const migrated = await this.dataSource.transaction(async (manager) => {
      const productRepository = manager.getRepository(Product);
      const rollRepository = manager.getRepository(InventoryRoll);
      const supplyRepository = manager.getRepository(InventorySupply);
      const products = await productRepository.find();
      const rolls = await rollRepository.find({ order: { id: 'ASC' } });
      const supplies = await supplyRepository.find({ order: { id: 'ASC' } });
      const rollNameCounts = new Map<string, number>();
      const claimedProductIds = new Set<number>();
      const rollMappings: [number, number][] = [];
      const supplyMappings: [number, number][] = [];
      const ambiguousRollIds: number[] = [];

      for (const roll of rolls) {
        const key = this.normalizeName(roll.nombre);
        rollNameCounts.set(key, (rollNameCounts.get(key) ?? 0) + 1);
      }

      let migratedRolls = 0;
      let migratedSupplies = 0;

      for (const roll of rolls) {
        if (roll.productId) {
          const mappedProduct = products.find((product) => product.id === roll.productId);
          if (mappedProduct?.category === ProductCategory.BOLSA) {
            continue;
          }
          this.verifyMappedProduct(products, roll.productId, ProductCategory.ROLLO);
          continue;
        }

        const originalName = roll.nombre.trim();
        const key = this.normalizeName(originalName);
        const seededRollMatches = products.filter((product) =>
          product.category === ProductCategory.ROLLO &&
          product.anchoCm === roll.anchoCm &&
          product.rollCategory === roll.category &&
          this.normalizeName(product.nombre) === key &&
          !claimedProductIds.has(product.id)
        );
        const matches = seededRollMatches.length
          ? seededRollMatches
          : products.filter((product) =>
              product.category === ProductCategory.MATERIA_PRIMA &&
              this.normalizeName(product.nombre) === key &&
              !claimedProductIds.has(product.id)
            );
        const isAmbiguous = (rollNameCounts.get(key) ?? 0) > 1 || matches.length > 1;
        if (isAmbiguous && seededRollMatches.length !== 1) {
          ambiguousRollIds.push(roll.id);
        }
        const canMerge = matches.length === 1 && (seededRollMatches.length === 1 || !isAmbiguous);
        const productName = seededRollMatches.length === 1
          ? seededRollMatches[0].nombre
          : isAmbiguous
            ? `${originalName} - Rollo ${roll.anchoCm} cm`
            : originalName;
        const product = canMerge ? matches[0] : productRepository.create();

        product.nombre = productName;
        product.category = ProductCategory.ROLLO;
        product.anchoCm = roll.anchoCm;
        product.rollCategory = roll.category;
        product.unidad = null;
        product.activo = product.id ? product.activo || roll.activo : roll.activo;

        const savedProduct = await productRepository.save(product);
        roll.nombre = productName;
        roll.productId = savedProduct.id;
        await rollRepository.save(roll);
        claimedProductIds.add(savedProduct.id);
        rollMappings.push([roll.id, savedProduct.id]);
        migratedRolls += 1;
      }

      for (const supply of supplies) {
        if (supply.productId) {
          this.verifyMappedProduct(products, supply.productId, ProductCategory.INSUMO_ADICIONAL);
          continue;
        }

        const product = await productRepository.save(productRepository.create({
          nombre: supply.nombre.trim(),
          category: ProductCategory.INSUMO_ADICIONAL,
          anchoCm: null,
          rollCategory: null,
          unidad: supply.unidad.trim(),
          activo: supply.activo
        }));
        supply.productId = product.id;
        await supplyRepository.save(supply);
        supplyMappings.push([supply.id, product.id]);
        migratedSupplies += 1;
      }

      await this.remapInventoryLines(manager, 'inventory_roll_lines', 'rollId', rollMappings);
      await this.remapInventoryLines(manager, 'inventory_supply_lines', 'supplyId', supplyMappings);

      return { migratedRolls, migratedSupplies, ambiguousRollIds };
    });

    if (migrated.migratedRolls || migrated.migratedSupplies) {
      this.logger.log(
        `Migrated ${migrated.migratedRolls} roll and ${migrated.migratedSupplies} supply catalog records.`
      );
    }
    if (migrated.ambiguousRollIds.length) {
      this.logger.warn(
        `Roll catalog records were kept separate for manual review (legacy IDs: ${migrated.ambiguousRollIds.join(', ')}).`
      );
    }
  }

  private async remapInventoryLines(
    manager: EntityManager,
    table: 'inventory_roll_lines' | 'inventory_supply_lines',
    idColumn: 'rollId' | 'supplyId',
    mappings: [number, number][]
  ): Promise<void> {
    if (!mappings.length) {
      return;
    }

    const caseParts = mappings.map(() => 'WHEN ? THEN ?').join(' ');
    const idPlaceholders = mappings.map(() => '?').join(', ');
    const params = [...mappings.flatMap(([sourceId, productId]) => [sourceId, productId])];
    params.push(...mappings.map(([sourceId]) => sourceId));

    await manager.query(
      `UPDATE \`${table}\` SET \`${idColumn}\` = CASE \`${idColumn}\` ${caseParts} ELSE \`${idColumn}\` END WHERE \`${idColumn}\` IN (${idPlaceholders})`,
      params
    );
  }

  private verifyMappedProduct(
    products: Product[],
    productId: number,
    expectedCategory: ProductCategory
  ): void {
    const product = products.find((item) => item.id === productId);
    if (!product || product.category !== expectedCategory) {
      throw new Error(
        `Legacy inventory catalog mapping ${productId} does not point to a ${expectedCategory} product.`
      );
    }
  }

  private normalizeName(value: string): string {
    return value.trim().toLocaleLowerCase();
  }
}
