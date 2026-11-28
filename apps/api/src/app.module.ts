import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { GlobalExceptionFilter } from './common/filters/global-exception.filter';
import { LoggingInterceptor } from './common/interceptors/logging.interceptor';
import { ResponseInterceptor } from './common/interceptors/response.interceptor';
import { RequestIdMiddleware } from './common/middleware/request-id.middleware';
import { MetricsModule } from './common/services/metrics.module';
import { IdempotencyService } from './common/services/idempotency.service';
import { loadAppConfig } from './config/app.config';
import { loadAuthConfig } from './config/auth.config';
import { DatabaseModule } from './database/database.module';
import { AuditModule } from './modules/audit/audit.module';
import { AuthModule } from './modules/auth/auth.module';
import { JwtAuthGuard } from './modules/auth/guards/jwt-auth.guard';
import { PermissionsGuard } from './modules/auth/guards/permissions.guard';
import { CompaniesModule } from './modules/companies/companies.module';
import { DeliveriesModule } from './modules/deliveries/deliveries.module';
import { DocumentsModule } from './modules/documents/documents.module';
import { FleetModule } from './modules/fleet/fleet.module';
import { HealthModule } from './modules/health/health.module';
import { ImportsModule } from './modules/imports/imports.module';
import { MessagingModule } from './modules/messaging/messaging.module';
import { OrdersModule } from './modules/orders/orders.module';
import { ReportsModule } from './modules/reports/reports.module';
import { SyncModule } from './modules/sync/sync.module';
import { SystemModule } from './modules/system/system.module';
import { TripsModule } from './modules/trips/trips.module';
import { WorkforceModule } from './modules/workforce/workforce.module';
import { UsersModule } from './modules/users/users.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [loadAppConfig, loadAuthConfig],
    }),
    ThrottlerModule.forRoot([
      {
        ttl: loadAppConfig().rateLimitTtlMs,
        limit: loadAppConfig().rateLimitMax,
      },
    ]),
    DatabaseModule,
    MetricsModule,
    AuthModule,
    UsersModule,
    CompaniesModule,
    HealthModule,
    FleetModule,
    WorkforceModule,
    OrdersModule,
    TripsModule,
    DeliveriesModule,
    DocumentsModule,
    MessagingModule,
    SyncModule,
    ImportsModule,
    ReportsModule,
    AuditModule,
    SystemModule,
  ],
  providers: [
    IdempotencyService,
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard,
    },
    {
      provide: APP_GUARD,
      useClass: PermissionsGuard,
    },
    {
      provide: APP_FILTER,
      useClass: GlobalExceptionFilter,
    },
    {
      provide: APP_INTERCEPTOR,
      useClass: LoggingInterceptor,
    },
    {
      provide: APP_INTERCEPTOR,
      useClass: ResponseInterceptor,
    },
  ],
  exports: [IdempotencyService],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer): void {
    consumer.apply(RequestIdMiddleware).forRoutes('*');
  }
}
