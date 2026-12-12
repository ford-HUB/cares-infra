import { Module } from '@nestjs/common';
import { ThrottlerModule } from '@nestjs/throttler';
import { EventsPublicController } from '../controllers/events-public-controller';
import { EventsRepository } from '../repositories/events-repository';
import { EventsPublicService } from '../services/events-public-service';
import {
  PUBLIC_IMAGE_RATE_LIMIT,
  PUBLIC_RATE_LIMIT_MESSAGE,
  PUBLIC_RATE_LIMIT_WINDOW_MS,
  PUBLIC_THROTTLER,
} from '../validators/events-public-validator';

@Module({
  // In-memory counts per instance; only applied where ThrottlerGuard is used
  // (the public events controller), so signed-in routes are not limited.
  imports: [
    ThrottlerModule.forRoot({
      throttlers: [
        {
          name: PUBLIC_THROTTLER,
          ttl: PUBLIC_RATE_LIMIT_WINDOW_MS,
          limit: PUBLIC_IMAGE_RATE_LIMIT,
        },
      ],
      errorMessage: PUBLIC_RATE_LIMIT_MESSAGE,
    }),
  ],
  controllers: [EventsPublicController],
  providers: [EventsPublicService, EventsRepository],
})
export class EventsPublicModule {}
