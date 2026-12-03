import { MigrationInterface, QueryRunner, Table, TableColumn, TableForeignKey } from 'typeorm';

export class AddBagsCategory1796338860000 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    const products = await queryRunner.getTable('products');
    if (!products) {
      return;
    }

    if (!products.findColumnByName('cantidadPorPaquete')) {
      await queryRunner.addColumn('products', new TableColumn({
        name: 'cantidadPorPaquete',
        type: 'int',
        isNullable: true
      }));
    }

    await queryRunner.query(
      `UPDATE \`products\`
       SET \`category\` = 'BOLSA',
           \`cantidadPorPaquete\` = 10,
           \`anchoCm\` = NULL,
           \`rollCategory\` = NULL,
           \`unidad\` = NULL
       WHERE \`category\` = 'ROLLO'
         AND LOWER(\`nombre\`) LIKE '%bolsa%'`
    );

    if (!(await queryRunner.getTable('inventories'))) {
      return;
    }

    if (!(await queryRunner.getTable('inventory_bag_lines'))) {
      await queryRunner.createTable(new Table({
        name: 'inventory_bag_lines',
        columns: [
          { name: 'id', type: 'int', isPrimary: true, isGenerated: true, generationStrategy: 'increment' },
          { name: 'inventoryId', type: 'int' },
          { name: 'bagId', type: 'int' },
          { name: 'bagName', type: 'varchar', length: '200' },
          { name: 'cantidadPorPaquete', type: 'int' },
          { name: 'quantity', type: 'int' },
          { name: 'legacyRollLineId', type: 'int', isNullable: true },
          { name: 'legacyRollWeightKg', type: 'decimal', precision: 12, scale: 3, isNullable: true }
        ],
        foreignKeys: [
          new TableForeignKey({
            columnNames: ['inventoryId'],
            referencedTableName: 'inventories',
            referencedColumnNames: ['id'],
            onDelete: 'CASCADE'
          })
        ]
      }), true);
    }

    const bagLines = await queryRunner.getTable('inventory_bag_lines');
    if (bagLines && !bagLines.findColumnByName('legacyRollLineId')) {
      await queryRunner.addColumn('inventory_bag_lines', new TableColumn({
        name: 'legacyRollLineId',
        type: 'int',
        isNullable: true
      }));
    }

    if (bagLines && !bagLines.findColumnByName('legacyRollWeightKg')) {
      await queryRunner.addColumn('inventory_bag_lines', new TableColumn({
        name: 'legacyRollWeightKg',
        type: 'decimal',
        precision: 12,
        scale: 3,
        isNullable: true
      }));
    }

    if (!(await queryRunner.getTable('inventory_roll_lines'))) {
      return;
    }

    await queryRunner.query(
      `INSERT INTO \`inventory_bag_lines\`
         (\`inventoryId\`, \`bagId\`, \`bagName\`, \`cantidadPorPaquete\`, \`quantity\`, \`legacyRollLineId\`, \`legacyRollWeightKg\`)
       SELECT \`line\`.\`inventoryId\`, \`line\`.\`rollId\`, \`line\`.\`rollName\`, 10, \`line\`.\`quantity\`, \`line\`.\`id\`, \`line\`.\`weightKg\`
       FROM \`inventory_roll_lines\` \`line\`
       INNER JOIN \`products\` \`product\` ON \`product\`.\`id\` = \`line\`.\`rollId\`
       WHERE \`product\`.\`category\` = 'BOLSA'
         AND NOT EXISTS (
           SELECT 1
           FROM \`inventory_bag_lines\` \`bagLine\`
           WHERE \`bagLine\`.\`legacyRollLineId\` = \`line\`.\`id\`
         )`
    );
    await queryRunner.query(
      `DELETE \`line\`
       FROM \`inventory_roll_lines\` \`line\`
       INNER JOIN \`products\` \`product\` ON \`product\`.\`id\` = \`line\`.\`rollId\`
       WHERE \`product\`.\`category\` = 'BOLSA'`
    );
  }

  async down(): Promise<void> {
    throw new Error('The bags category migration cannot safely restore migrated inventory records to roll lines.');
  }
}
