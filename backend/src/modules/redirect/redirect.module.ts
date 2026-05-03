import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { RedirectService } from './redirect.service';
import { RedirectController } from './redirect.controller';
import { HealthController } from './health.controller';

@Module({
  imports: [ConfigModule],
  providers: [RedirectService],
  controllers: [HealthController, RedirectController],
})
export class RedirectModule {}
