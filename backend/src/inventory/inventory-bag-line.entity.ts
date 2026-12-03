import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn
} from 'typeorm';
import { Inventory } from './inventory.entity';
import { decimalNumberTransformer } from './decimal.transformer';

@Entity('inventory_bag_lines')
export class InventoryBagLine {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'int' })
  inventoryId: number;

  @ManyToOne(() => Inventory, (inventory) => inventory.bagLines, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'inventoryId' })
  inventory: Inventory;

  @Column({ type: 'int' })
  bagId: number;

  @Column({ type: 'varchar', length: 200 })
  bagName: string;

  @Column({ type: 'int' })
  cantidadPorPaquete: number;

  @Column({ type: 'int' })
  quantity: number;

  @Column({ type: 'int', nullable: true })
  legacyRollLineId?: number | null;

  @Column({
    type: 'decimal',
    precision: 12,
    scale: 3,
    nullable: true,
    transformer: decimalNumberTransformer
  })
  legacyRollWeightKg?: number | null;
}
