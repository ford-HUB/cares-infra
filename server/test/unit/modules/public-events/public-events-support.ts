import { setCaseUnit } from '../../../config/test-case';
import { EventStatus } from '../../../../src/infastructures/prisma/common/client';
import type { S3Service } from '../../../../src/infastructures/s3/s3-service';
import type { PrismaService } from '../../../../src/infastructures/prisma/prisma-service';
import {
  EventsRepository,
  type PublicEventRow,
} from '../../../../src/modules/events/repositories/events-repository';
import { EventsPublicService } from '../../../../src/modules/events/services/events-public-service';

setCaseUnit({
  module: 'Events Module',
  unit: 'Public Happening Now',
  prefix: 'PUB-EVT',
});

export { EventStatus };

export const NOW = new Date('2026-12-12T03:00:00Z');

export const eventRow = (
  overrides: Partial<PublicEventRow> = {},
): PublicEventRow => ({
  event_id: 1,
  title: 'Coastal Clean-Up Drive',
  description: 'Volunteers clear plastic along the shoreline.',
  organizer_name: 'College of Teacher Education',
  department: null,
  location: 'Barangay Looc, Mandaue City',
  event_started: new Date('2026-12-12T00:00:00Z'),
  event_ended: new Date('2026-12-12T05:00:00Z'),
  participants: 64,
  max_participants: 80,
  images: ['https://storage.example/cares/events/1-photo.jpg'],
  ...overrides,
});

/** The service over a fake repository; `s3` records what was read. */
export function serviceWith(options: {
  ongoing?: PublicEventRow[];
  upcoming?: PublicEventRow[];
  listed?: PublicEventRow | null;
}) {
  const repository = {
    findPublicOngoing: jest.fn().mockResolvedValue(options.ongoing ?? []),
    findPublicUpcoming: jest.fn().mockResolvedValue(options.upcoming ?? []),
    findPublicListed: jest.fn().mockResolvedValue(options.listed ?? null),
  };
  const s3 = {
    getObject: jest.fn().mockResolvedValue({
      buffer: Buffer.from('image-bytes'),
      contentType: 'image/jpeg',
    }),
  };
  const service = new EventsPublicService(
    repository as unknown as EventsRepository,
    s3 as unknown as S3Service,
  );
  return { service, repository, s3 };
}

/** One recorded Prisma `findMany` / `findFirst` call. */
export interface EventQuery {
  where: Record<string, unknown>;
  select: Record<string, unknown>;
  take?: number;
}

/** The real repository over a Prisma fake that records each query's arguments. */
export function repositoryWithPrismaSpy() {
  const findMany = jest.fn().mockResolvedValue([]);
  const findFirst = jest.fn().mockResolvedValue(null);
  const prisma = { event: { findMany, findFirst } };
  const repository = new EventsRepository(prisma as unknown as PrismaService);
  const queries = () =>
    (findMany.mock.calls as [EventQuery][]).map(([query]) => query);
  return { repository, queries, findFirst };
}
