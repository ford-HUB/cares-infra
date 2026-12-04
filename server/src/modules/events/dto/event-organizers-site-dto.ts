import { z } from 'zod';
import {
  CreateEventOrganizerSchema,
  EventOrganizerResponseSchema,
} from '../validators/event-organizers-site-validator';

export type CreateEventOrganizerDto = z.infer<
  typeof CreateEventOrganizerSchema
>;
export type EventOrganizerDto = z.infer<typeof EventOrganizerResponseSchema>;
