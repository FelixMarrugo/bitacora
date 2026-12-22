import {
  Column,
  CreateDateColumn,
  Entity,
  OneToMany,
  PrimaryGeneratedColumn
} from 'typeorm';
import { InventoryRollLine } from './inventory-roll-line.entity';
import { InventoryBagLine } from './inventory-bag-line.entity';
import { InventorySupplyLine } from './inventory-supply-line.entity';

@Entity('inventories')
export class Inventory {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'date' })
  fecha: string;

  @Column({ type: 'int' })
  createdByUserId: number;

  @Column({ type: 'varchar', length: 100 })
  createdByUsername: string;

  @Column({ type: 'varchar', length: 200, nullable: true })
  createdByName?: string | null;

  @CreateDateColumn({ type: 'timestamp' })
  createdAt: Date;

  @OneToMany(() => InventoryRollLine, (line) => line.inventory)
  rollLines: InventoryRollLine[];

  @OneToMany(() => InventoryBagLine, (line) => line.inventory)
  bagLines: InventoryBagLine[];

  @OneToMany(() => InventorySupplyLine, (line) => line.inventory)
  supplyLines: InventorySupplyLine[];
}
