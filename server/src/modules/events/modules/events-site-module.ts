import { Module } from '@nestjs/common';
import { EventOrganizersSiteController } from '../controllers/event-organizers-site-controller';
import { EventsSiteController } from '../controllers/events-site-controller';
import { EventOrganizersRepository } from '../repositories/event-organizers-repository';
import { EventsRepository } from '../repositories/events-repository';
import { EventOrganizersSiteService } from '../services/event-organizers-site-service';
import { EventsSiteService } from '../services/events-site-service';

@Module({
  controllers: [EventsSiteController, EventOrganizersSiteController],
  providers: [
    EventsSiteService,
    EventsRepository,
    EventOrganizersSiteService,
    EventOrganizersRepository,
  ],
  exports: [EventsSiteService],
})
export class EventsSiteModule {}
