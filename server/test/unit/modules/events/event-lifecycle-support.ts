import { setCaseUnit } from '../../../config/test-case';
import { EventStatus } from '../../../../src/infastructures/prisma/common/client';

setCaseUnit({ module: 'Event Module', unit: 'Housekeeping Buffer', prefix: 'EVT-HK' });

export const NOW = new Date('2026-12-10T08:00:00.000Z').getTime();
export const DAY = 24 * 60 * 60 * 1000;

export function event(status: EventStatus, endedDaysAgo: number, updatedDaysAgo = endedDaysAgo) {
  return {
    status,
    event_ended: new Date(NOW - endedDaysAgo * DAY),
    updatedAt: new Date(NOW - updatedDaysAgo * DAY),
  };
}
