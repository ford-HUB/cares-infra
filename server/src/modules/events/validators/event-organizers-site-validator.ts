import { z } from 'zod';
import { plainLabel } from '../../../shared/validators/plain-label-validator';

/** Parent and sub item are joined into the event's 255-character organizer text. */
export const EVENT_ORGANIZER_NAME_MAX = 120;

export const EventOrganizerIdParamSchema = z.uuid();

export const CreateEventOrganizerSchema = z.object({
  name: plainLabel(
    z.string().trim().min(2).max(EVENT_ORGANIZER_NAME_MAX),
    'Organizer name',
  ),
  /** Absent adds a top-level entry. */
  parent_id: z.uuid().optional(),
});

const EventOrganizerChildSchema = z.object({
  organizer_id: z.string(),
  name: z.string(),
});

export const EventOrganizerResponseSchema = z.object({
  organizer_id: z.string(),
  name: z.string(),
  parent_id: z.string().nullable(),
  children: z.array(EventOrganizerChildSchema),
});

export const EventOrganizerListResponseSchema = z.array(
  EventOrganizerResponseSchema,
);

export const DeleteEventOrganizerResponseSchema = z.object({
  deleted: z.boolean(),
});
