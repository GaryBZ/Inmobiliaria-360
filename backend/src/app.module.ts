import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from './auth/auth.module';
import { DomainModule } from './domain/domain.module';
import { DashboardModule } from './dashboard/dashboard.module';
import { UploadsModule } from './uploads/uploads.module';
import { ReportsModule } from './reports/reports.module';
import { entities } from './domain/entities';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, envFilePath: '.env' }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'postgres' as const,
        host: config.get<string>('DATABASE_HOST', 'localhost'),
        port: config.get<number>('DATABASE_PORT', 5432),
        username: config.get<string>('DATABASE_USER', 'inmogestion_dev'),
        password: config.get<string>('DATABASE_PASSWORD', 'dev-only-change-me'),
        database: config.get<string>('DATABASE_NAME', 'inmogestion360'),
        entities,
        synchronize: false,
        autoLoadEntities: false,
        retryAttempts: 2,
      }),
    }),
    AuthModule,
    DomainModule,
    DashboardModule,
    ReportsModule,
    UploadsModule,
  ],
})
export class AppModule {}
