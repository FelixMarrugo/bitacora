import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm';
import { ProductCategory } from '../catalogs/product-category.enum';
import { InventoryRollCategory } from '../inventory/inventory-roll-category.enum';

interface RollConsumptionSeed {
  name: string;
  widthCm: number;
  category: InventoryRollCategory;
  weeklyConsumption: number;
}

const ROLL_CONSUMPTION_SEED: RollConsumptionSeed[] = [
  { name: 'Pan de leche', widthCm: 28, category: InventoryRollCategory.PAN_MASA, weeklyConsumption: 25 },
  { name: 'Pan aliñado', widthCm: 32, category: InventoryRollCategory.PAN_MASA, weeklyConsumption: 6.5 },
  { name: 'Galleta de queso', widthCm: 28, category: InventoryRollCategory.PAN_MASA, weeklyConsumption: 175 },
  { name: 'Pan mogolla', widthCm: 34, category: InventoryRollCategory.PAN_MASA, weeklyConsumption: 27 },
  { name: 'Pan de queso', widthCm: 25, category: InventoryRollCategory.PAN_MASA, weeklyConsumption: 35 },
  { name: 'Pan tostado (sal)', widthCm: 26, category: InventoryRollCategory.PAN_MASA, weeklyConsumption: 45 },
  { name: 'Pan bocadillo', widthCm: 28, category: InventoryRollCategory.PAN_MASA, weeklyConsumption: 18.9 },
  { name: 'Pan mogollita', widthCm: 28, category: InventoryRollCategory.PAN_MASA, weeklyConsumption: 7.2 },
  { name: 'Pan uva', widthCm: 28, category: InventoryRollCategory.PAN_MASA, weeklyConsumption: 3 },
  { name: 'Ponque de Vainilla', widthCm: 24, category: InventoryRollCategory.PAN_MASA, weeklyConsumption: 10.8 },
  { name: 'Pan combinado', widthCm: 34, category: InventoryRollCategory.PAN_MASA, weeklyConsumption: 16.9 },
  { name: 'Galleta de coco', widthCm: 28, category: InventoryRollCategory.PAN_MASA, weeklyConsumption: 7.2 },
  { name: 'Galleta de limon', widthCm: 28, category: InventoryRollCategory.PAN_MASA, weeklyConsumption: 7.2 },
  { name: 'Pan tostada', widthCm: 36, category: InventoryRollCategory.PAN_MASA, weeklyConsumption: 15 },
  { name: 'Pan de mantequilla', widthCm: 30, category: InventoryRollCategory.PAN_MASA, weeklyConsumption: 90 },
  { name: 'Pan mogolla integral', widthCm: 34, category: InventoryRollCategory.PAN_MASA, weeklyConsumption: 6.6 },
  { name: 'Rollo Generico', widthCm: 36, category: InventoryRollCategory.GENERICOS, weeklyConsumption: 16.9 },
  { name: 'Rollo Generico', widthCm: 32, category: InventoryRollCategory.GENERICOS, weeklyConsumption: 6.5 },
  { name: 'Rollo Generico', widthCm: 28, category: InventoryRollCategory.GENERICOS, weeklyConsumption: 7.2 },
  { name: 'Rollo Generico', widthCm: 26, category: InventoryRollCategory.GENERICOS, weeklyConsumption: 37.8 },
  { name: 'Hogaza pan', widthCm: 36, category: InventoryRollCategory.HOGAZA, weeklyConsumption: 0 },
  { name: 'Hogaza pan', widthCm: 32, category: InventoryRollCategory.HOGAZA, weeklyConsumption: 0 },
  { name: 'Hogaza Muffins', widthCm: 28, category: InventoryRollCategory.HOGAZA, weeklyConsumption: 0 },
  { name: 'Hogaza Muffins', widthCm: 26, category: InventoryRollCategory.HOGAZA, weeklyConsumption: 0 },
  { name: 'Hogaza Galleta', widthCm: 26, category: InventoryRollCategory.HOGAZA, weeklyConsumption: 0 },
  { name: 'Hogaza Galleta', widthCm: 28, category: InventoryRollCategory.HOGAZA, weeklyConsumption: 0 },
  { name: 'Hogaza pan', widthCm: 28, category: InventoryRollCategory.HOGAZA, weeklyConsumption: 0 },
  { name: 'Hogaza pan', widthCm: 26, category: InventoryRollCategory.HOGAZA, weeklyConsumption: 0 },
  { name: 'Transparente', widthCm: 36, category: InventoryRollCategory.TRANSPARENTES, weeklyConsumption: 0 }
];

export class AddWeeklyRollConsumption1796661000000 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    const products = await queryRunner.getTable('products');
    if (!products) {
      return;
    }

    if (!products.findColumnByName('consumoPromedioSemanal')) {
      await queryRunner.addColumn('products', new TableColumn({
        name: 'consumoPromedioSemanal',
        type: 'decimal',
        precision: 12,
        scale: 3,
        isNullable: true
      }));
    }

    for (const roll of ROLL_CONSUMPTION_SEED) {
      const matches = await queryRunner.query(
        `SELECT \`id\` FROM \`products\`
         WHERE \`category\` = ?
           AND \`rollCategory\` = ?
           AND \`anchoCm\` = ?
           AND (
             LOWER(TRIM(\`nombre\`)) = LOWER(?)
             OR LOWER(TRIM(\`nombre\`)) = LOWER(CONCAT(?, ' - Rollo ', ?, ' cm'))
           )`,
        [
          ProductCategory.ROLLO,
          roll.category,
          roll.widthCm,
          roll.name,
          roll.name,
          roll.widthCm
        ]
      ) as { id: number }[];

      if (matches.length) {
        await queryRunner.query(
          `UPDATE \`products\`
           SET \`consumoPromedioSemanal\` = ?
           WHERE \`id\` IN (${matches.map(() => '?').join(', ')})`,
          [roll.weeklyConsumption, ...matches.map((product) => product.id)]
        );
        continue;
      }

      await queryRunner.query(
        `INSERT INTO \`products\`
           (\`nombre\`, \`category\`, \`anchoCm\`, \`rollCategory\`, \`unidad\`,
            \`cantidadPorPaquete\`, \`consumoPromedioSemanal\`, \`activo\`, \`createdAt\`)
         VALUES (?, ?, ?, ?, NULL, NULL, ?, 1, CURRENT_TIMESTAMP)`,
        [
          roll.name,
          ProductCategory.ROLLO,
          roll.widthCm,
          roll.category,
          roll.weeklyConsumption
        ]
      );
    }
  }

  async down(): Promise<void> {
    throw new Error('The roll consumption data migration cannot be safely reverted.');
  }
}
