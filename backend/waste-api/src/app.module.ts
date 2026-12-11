import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { ReportsModule } from './reports/reports.module';
import { BinsModule } from './bins/bins.module';
import { UsersModule } from './users/users.module';
import { AuthModule } from './auth/auth.module';
import { AuthenticationModule } from '@nestjs/authentication';
import { AuthorizationModule } from '@nestjs/authorization';
import { PickupsModule } from './pickups/pickups.module';
import { HealthModule } from './health/health.module';
import { RateLimitModule } from './rate-limit/rate-limit.module';
import { DashboardModule } from './dashboard/dashboard.module';
import { AlertsModule } from './alerts/alerts.module';

@Module({
  imports: [ConfigModule.forRoot({ isGlobal: true }),
    AuthenticationModule.forRootAsync({
  imports: [ConfigModule],
  inject: [ConfigService],
  useFactory: (config: ConfigService) => ({
    accessToken: {
      key: config.getOrThrow<string>('JWT_SECRET'),
      ttl: '15m',
    },
    refreshToken: false,
  }),
}),AuthorizationModule.forRoot(),
TypeOrmModule.forRootAsync({
  imports: [ConfigModule],
  inject: [ConfigService],
  useFactory: (config: ConfigService) => ({
    type: 'postgres',
    url: config.getOrThrow<string>('DATABASE_URL'),
    autoLoadEntities: true,
    synchronize: false,
  }),
}),
ReportsModule,
BinsModule,
UsersModule,
AuthModule,
PickupsModule,
HealthModule,
RateLimitModule,
DashboardModule,
AlertsModule,],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
