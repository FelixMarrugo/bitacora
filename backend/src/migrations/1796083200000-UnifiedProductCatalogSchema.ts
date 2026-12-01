import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm';

export class UnifiedProductCatalogSchema1796083200000 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    const tableNames = [
      'products',
      'inventory_roll_catalog',
      'inventory_supply_catalog',
      'inventory_roll_lines',
      'inventory_supply_lines',
      'inventories'
    ];
    const existingTables = await Promise.all(tableNames.map((name) => queryRunner.getTable(name)));
    if (!existingTables.some(Boolean)) {
      return;
    }
    if (existingTables.some((table) => !table)) {
      throw new Error('Cannot migrate the unified catalog because the existing schema is incomplete.');
    }

    await this.addColumnIfMissing(queryRunner, 'products', new TableColumn({
      name: 'category',
      type: 'varchar',
      length: '32',
      default: "'MATERIA_PRIMA'"
    }));
    await this.addColumnIfMissing(queryRunner, 'products', new TableColumn({
      name: 'anchoCm',
      type: 'int',
      isNullable: true
    }));
    await this.addColumnIfMissing(queryRunner, 'products', new TableColumn({
      name: 'rollCategory',
      type: 'varchar',
      length: '40',
      isNullable: true
    }));
    await this.addColumnIfMissing(queryRunner, 'products', new TableColumn({
      name: 'unidad',
      type: 'varchar',
      length: '30',
      isNullable: true
    }));
    await this.addColumnIfMissing(queryRunner, 'inventory_roll_catalog', new TableColumn({
      name: 'productId',
      type: 'int',
      isNullable: true
    }));
    await this.addColumnIfMissing(queryRunner, 'inventory_supply_catalog', new TableColumn({
      name: 'productId',
      type: 'int',
      isNullable: true
    }));

    await this.dropCatalogForeignKeys(queryRunner, 'inventory_roll_lines', 'rollId', 'inventory_roll_catalog');
    await this.dropCatalogForeignKeys(queryRunner, 'inventory_supply_lines', 'supplyId', 'inventory_supply_catalog');

    await queryRunner.query('DELETE FROM `inventory_roll_lines`');
    await queryRunner.query('DELETE FROM `inventory_supply_lines`');
    await queryRunner.query('DELETE FROM `inventories`');
  }

  async down(): Promise<void> {
    throw new Error('The unified catalog migration cannot be safely reverted after inventory IDs are remapped.');
  }

  private async addColumnIfMissing(
    queryRunner: QueryRunner,
    tableName: string,
    column: TableColumn
  ): Promise<void> {
    const table = await queryRunner.getTable(tableName);
    if (!table) {
      return;
    }
    if (!table.findColumnByName(column.name)) {
      await queryRunner.addColumn(tableName, column);
    }
  }

  private async dropCatalogForeignKeys(
    queryRunner: QueryRunner,
    tableName: string,
    columnName: string,
    referencedTableName: string
  ): Promise<void> {
    const table = await queryRunner.getTable(tableName);
    if (!table) {
      return;
    }

    const foreignKeys = table.foreignKeys.filter((foreignKey) =>
      foreignKey.columnNames.includes(columnName) &&
      foreignKey.referencedTableName === referencedTableName
    );
    for (const foreignKey of foreignKeys) {
      await queryRunner.dropForeignKey(tableName, foreignKey);
    }
  }
}
