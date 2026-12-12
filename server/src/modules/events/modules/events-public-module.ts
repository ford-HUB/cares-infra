import { Module } from '@nestjs/common';
import { EventsPublicController } from '../controllers/events-public-controller';
import { EventsRepository } from '../repositories/events-repository';
import { EventsPublicService } from '../services/events-public-service';

@Module({
  controllers: [EventsPublicController],
  providers: [EventsPublicService, EventsRepository],
})
export class EventsPublicModule {}
