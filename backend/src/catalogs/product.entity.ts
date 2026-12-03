import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from 'typeorm';
import { InventoryRollCategory } from '../inventory/inventory-roll-category.enum';
import { ProductCategory } from './product-category.enum';

@Entity('products')
export class Product {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'varchar', length: 200 })
  nombre: string;

  @Column({ type: 'varchar', length: 32, default: ProductCategory.MATERIA_PRIMA })
  category: ProductCategory;

  @Column({ type: 'int', nullable: true })
  anchoCm?: number | null;

  @Column({ type: 'varchar', length: 40, nullable: true })
  rollCategory?: InventoryRollCategory | null;

  @Column({ type: 'varchar', length: 30, nullable: true })
  unidad?: string | null;

  @Column({ type: 'int', nullable: true })
  cantidadPorPaquete?: number | null;

  @Column({ type: 'boolean', default: true })
  activo: boolean;

  @CreateDateColumn({ type: 'timestamp' })
  createdAt: Date;
}
