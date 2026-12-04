import { autoMock } from '../../../config/layer-harness';
import { setCaseUnit } from '../../../config/test-case';
import { EventStatus } from '../../../../src/infastructures/prisma/common/client';
import { EventsSiteService } from '../../../../src/modules/events/services/events-site-service';

setCaseUnit({ module: 'Manage Event Module', unit: 'Re-open Cancelled Event', prefix: 'EVT-RO' });

export const HOUR = 60 * 60 * 1000;
export const DAY = 24 * HOUR;
export const CALLER = { sub: 'director-user-id' } as never;

export const CONTACTS = [
  { email: 'ana.volunteer@example.com', firstname: 'Ana' },
  { email: 'ben.beneficiary@example.com', firstname: 'Ben' },
];

/** A cancelled event two days out, cancelled yesterday (inside the 3-day buffer). */
export function storedEvent(overrides: Record<string, unknown> = {}) {
  const now = Date.now();
  return {
    event_id: 7,
    title: 'Coastal Clean-up Drive',
    description: 'Beach clean-up with the barangay.',
    location: 'Talisay Beach, Cebu',
    organizer_name: 'College of Computer Studies - Juan Dela Cruz',
    category: 'Community',
    department: null,
    specified_category: null,
    images: [] as string[],
    status: EventStatus.Cancelled,
    event_started: new Date(now + 2 * DAY),
    event_ended: new Date(now + 2 * DAY + 4 * HOUR),
    participants: 2,
    max_participants: 30,
    funds_donation: false,
    goods_donation: false,
    goods_types: [] as string[],
    beneficiary_applicable: false,
    max_beneficiaries: null,
    geojson: null,
    area_sqm: null,
    marker_lat: null,
    marker_lng: null,
    createdAt: new Date(now - 10 * DAY),
    updatedAt: new Date(now - DAY),
    ...overrides,
  };
}

/**
 * Real service over mocked collaborators. `reopenCancelled` re-opens the stored row
 * (unless `alreadyReopened`), and the next `findById` returns it with its new status.
 */
export function buildService(
  event: ReturnType<typeof storedEvent> | null,
  contacts = CONTACTS,
  { alreadyReopened = false } = {},
) {
  let current = event;
  const repository = autoMock<any>({
    findById: jest.fn(async () => current),
    reopenCancelled: jest.fn(async (_id: number, status: EventStatus) => {
      if (alreadyReopened || !current) return 0;
      current = { ...current, status, updatedAt: new Date() };
      return 1;
    }),
    findRegisteredContacts: jest.fn(async () => contacts),
    findRegisteredUserIds: jest.fn(async () => ({
      volunteers: ['volunteer-1'],
      beneficiaries: ['beneficiary-1'],
    })),
  });
  const audit = autoMock<any>();
  const notifications = autoMock<any>();
  const email = autoMock<any>();
  const service = new EventsSiteService(repository, autoMock<any>(), audit, notifications, email);
  return { service, repository, audit, notifications, email };
}
