import { z } from 'zod';
import { EventStatus } from '../../../infastructures/prisma/common/client';
import {
  CreateEventSchema,
  EventRecordResponseSchema,
  EventRegisteredCountsResponseSchema,
  EventResponseSchema,
  UpdateDonationsSchema,
  UpdateEventSchema,
} from '../validators/events-site-validator';

export type CreateEventDto = z.infer<typeof CreateEventSchema>;
export type UpdateEventDto = z.infer<typeof UpdateEventSchema>;
export type UpdateDonationsDto = z.infer<typeof UpdateDonationsSchema>;
export type EventDto = z.infer<typeof EventResponseSchema>;
export type EventRecordDto = z.infer<typeof EventRecordResponseSchema>;
export type EventRegisteredCountsDto = z.infer<
  typeof EventRegisteredCountsResponseSchema
>;

/** Never serialized. */
export interface PersistEventDto {
  title: string;
  description: string;
  event_started: Date;
  event_ended: Date;
  location: string;
  max_participants: number;
  organizer_name: string;
  category: string;
  department: string | null;
  specified_category: string | null;
  images: string[];
  status: EventStatus;
  funds_donation: boolean;
  goods_donation: boolean;
  goods_types: string[];
  beneficiary_applicable: boolean;
  max_beneficiaries: number | null;
  geojson: unknown | null;
  area_sqm: number | null;
  marker_lat: number | null;
  marker_lng: number | null;
}
