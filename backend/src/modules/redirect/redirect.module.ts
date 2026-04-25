import { Module } from '@nestjs/common';
import { RedirectService } from './redirect.service';
import { RedirectController } from './redirect.controller';
import { HealthController } from './health.controller';

@Module({
  providers: [RedirectService],
  controllers: [RedirectController, HealthController],
})
export class RedirectModule {}
