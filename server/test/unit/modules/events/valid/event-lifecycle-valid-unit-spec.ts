import { asCase } from '../../../../config/test-case';
import { EventStatus } from '../../../../../src/infastructures/prisma/common/client';
import {
  closedAt,
  housekeepingAt,
  isInHousekeeping,
} from '../../../../../src/modules/events/services/event-lifecycle';
import { DAY, NOW, event } from '../event-lifecycle-support';

describe('event lifecycle · move closed events to housekeeping after the buffer', () => {
  asCase('valid', 'A completed event that ended 4 days ago').it('is in housekeeping', () => {
    expect(isInHousekeeping(event(EventStatus.Completed, 4), NOW)).toBe(true);
  });

  asCase('valid', 'A completed event exactly 3 days after its end').it('enters housekeeping', () => {
    expect(isInHousekeeping(event(EventStatus.Completed, 3), NOW)).toBe(true);
  });

  asCase('valid', 'An event whose status still says Ongoing but ended 5 days ago').it('is in housekeeping', () => {
    expect(isInHousekeeping(event(EventStatus.Ongoing, 5), NOW)).toBe(true);
  });

  asCase('valid', 'A cancelled event last changed 4 days ago').it('is in housekeeping, counted from the cancellation', () => {
    const cancelled = event(EventStatus.Cancelled, -10, 4);
    expect(closedAt(cancelled, NOW)?.getTime()).toBe(NOW - 4 * DAY);
    expect(isInHousekeeping(cancelled, NOW)).toBe(true);
  });

  asCase('valid', 'The housekeeping date of a completed event').it('is its end plus 3 days', () => {
    expect(housekeepingAt(event(EventStatus.Completed, 1), NOW)?.getTime()).toBe(NOW - DAY + 3 * DAY);
  });
});
