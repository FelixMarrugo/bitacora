import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from './auth/auth.module';
import { EntriesModule } from './entries/entries.module';
import { DashboardModule } from './dashboard/dashboard.module';
import { UsersModule } from './users/users.module';
import { CatalogsModule } from './catalogs/catalogs.module';
import { InventoryModule } from './inventory/inventory.module';
import { UnifiedProductCatalogSchema1796083200000 } from './migrations/1796083200000-UnifiedProductCatalogSchema';
import { AddBagsCategory1796338860000 } from './migrations/1796338860000-AddBagsCategory';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env'
    }),
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        type: 'mysql',
        host: configService.get<string>('DB_HOST', 'localhost'),
        port: configService.get<number>('DB_PORT', 3306),
        username: configService.get<string>('DB_USERNAME', 'root'),
        password: configService.get<string>('DB_PASSWORD', 'root'),
        database: configService.get<string>('DB_NAME', 'bitacora'),
        autoLoadEntities: true,
        migrations: [
          UnifiedProductCatalogSchema1796083200000,
          AddBagsCategory1796338860000
        ],
        migrationsRun: true,
        synchronize: configService.get<boolean>('DB_SYNCHRONIZE', true),
        logging: false
      })
    }),
    AuthModule,
    EntriesModule,
    DashboardModule,
    UsersModule,
    CatalogsModule,
    InventoryModule
  ]
})
export class AppModule {}
