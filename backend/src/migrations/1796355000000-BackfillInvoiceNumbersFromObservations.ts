import { MigrationInterface, QueryRunner } from 'typeorm';

interface EntryInvoiceObservation {
  id: number;
  observaciones: string;
}

export class BackfillInvoiceNumbersFromObservations1796355000000 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    const entries: EntryInvoiceObservation[] = await queryRunner.query(
      `SELECT \`id\`, \`observaciones\`
       FROM \`entries\`
       WHERE \`observaciones\` IS NOT NULL
         AND TRIM(\`observaciones\`) <> ''
         AND (\`numeroFacturas\` IS NULL OR TRIM(\`numeroFacturas\`) = '')`
    );

    for (const entry of entries) {
      const references = [...entry.observaciones.matchAll(/\bfacturas?\b\s*(?:#\s*)?(\d[\d-]*)/gi)]
        .map((match) => match[1]);
      const invoiceNumbers = [...new Set(references)].join(', ');

      if (!invoiceNumbers) {
        continue;
      }
      if (invoiceNumbers.length > 500) {
        throw new Error(`Invoice references in entry ${entry.id} exceed the 500-character limit.`);
      }

      await queryRunner.query(
        `UPDATE \`entries\`
         SET \`numeroFacturas\` = ?
         WHERE \`id\` = ?
           AND (\`numeroFacturas\` IS NULL OR TRIM(\`numeroFacturas\`) = '')`,
        [invoiceNumbers, entry.id]
      );
    }
  }

  async down(): Promise<void> {
    throw new Error('Invoice numbers recovered from observations cannot be reverted without risking data loss.');
  }
}
