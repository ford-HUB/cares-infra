import { z } from 'zod';
import {
  HappeningNowResponseSchema,
  PublicEventSchema,
} from '../validators/events-public-validator';

export type PublicEventDto = z.infer<typeof PublicEventSchema>;
export type HappeningNowDto = z.infer<typeof HappeningNowResponseSchema>;
