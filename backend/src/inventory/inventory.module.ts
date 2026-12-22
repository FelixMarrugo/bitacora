import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Product } from '../catalogs/product.entity';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { InventoryController } from './inventory.controller';
import { InventoryRollLine } from './inventory-roll-line.entity';
import { InventoryBagLine } from './inventory-bag-line.entity';
import { InventoryRoll } from './inventory-roll.entity';
import { InventoryService } from './inventory.service';
import { InventorySupplyLine } from './inventory-supply-line.entity';
import { InventorySupply } from './inventory-supply.entity';
import { Inventory } from './inventory.entity';
import { UnifiedCatalogMigrationService } from './unified-catalog-migration.service';
import { User } from '../users/user.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Inventory,
      Product,
      InventoryRoll,
      InventoryRollLine,
      InventoryBagLine,
      InventorySupply,
      InventorySupplyLine,
      User
    ])
  ],
  controllers: [InventoryController],
  providers: [InventoryService, JwtAuthGuard, UnifiedCatalogMigrationService]
})
export class InventoryModule {}
