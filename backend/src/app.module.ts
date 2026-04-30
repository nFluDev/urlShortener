import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ScheduleModule } from '@nestjs/schedule';
import { ThrottlerModule } from '@nestjs/throttler';
import { ServeStaticModule } from '@nestjs/serve-static';
import { APP_GUARD } from '@nestjs/core';
import { join, isAbsolute } from 'path';
import configuration from './config/configuration';
import { PrismaModule } from './prisma/prisma.module';
import { RedisModule } from './redis/redis.module';
import { AuthModule } from './modules/auth/auth.module';
import { UsersModule } from './modules/users/users.module';
import { LinksModule } from './modules/links/links.module';
import { AnalyticsModule } from './modules/analytics/analytics.module';
import { DomainsModule } from './modules/domains/domains.module';
import { ImagesModule } from './modules/images/images.module';
import { AdminModule } from './modules/admin/admin.module';
import { RedirectModule } from './modules/redirect/redirect.module';
import { MailModule } from './modules/mail/mail.module';
import { SiteConfigModule } from './modules/config/config.module';
import { JwtAuthGuard } from './common/guards/jwt-auth.guard';
import { TurnstileModule } from './common/services/turnstile.module';
import { AnalyticsAggregationWorker } from './workers/analytics-aggregation.worker';
import { CleanupWorker } from './workers/cleanup.worker';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [configuration],
    }),
    ScheduleModule.forRoot(),
    ThrottlerModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        throttlers: [
          {
            ttl: 900,
            limit: config.get<number>('rateLimit.max', 100),
          },
        ],
      }),
    }),
    ServeStaticModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => [
        {
          rootPath: (() => { const d = config.get<string>('uploads.dir', './uploads'); return isAbsolute(d) ? d : join(process.cwd(), d); })(),
          serveRoot: '/uploads',
          serveStaticOptions: { index: false },
        },
      ],
    }),
    PrismaModule,
    RedisModule,
    TurnstileModule,
    MailModule,
    AuthModule,
    UsersModule,
    LinksModule,
    AnalyticsModule,
    DomainsModule,
    ImagesModule,
    AdminModule,
    RedirectModule,
    SiteConfigModule,
  ],
  providers: [
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard,
    },
    AnalyticsAggregationWorker,
    CleanupWorker,
  ],
})
export class AppModule {}
