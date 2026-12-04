import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm';

export class AddErpEntryDetails1796354400000 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    const entries = await queryRunner.getTable('entries');
    if (!entries) {
      return;
    }

    if (!entries.findColumnByName('consecutivoErp')) {
      await queryRunner.addColumn('entries', new TableColumn({
        name: 'consecutivoErp',
        type: 'varchar',
        length: '120',
        isNullable: true
      }));
    }

    if (!entries.findColumnByName('numeroFacturas')) {
      await queryRunner.addColumn('entries', new TableColumn({
        name: 'numeroFacturas',
        type: 'varchar',
        length: '500',
        isNullable: true
      }));
    }
  }

  async down(): Promise<void> {
    throw new Error('ERP entry details cannot be removed without discarding data entered after this migration.');
  }
}
