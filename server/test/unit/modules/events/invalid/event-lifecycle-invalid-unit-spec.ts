import { asCase } from '../../../../config/test-case';
import { EventStatus } from '../../../../../src/infastructures/prisma/common/client';
import {
  closedAt,
  housekeepingAt,
  isInHousekeeping,
} from '../../../../../src/modules/events/services/event-lifecycle';
import { NOW, event } from '../event-lifecycle-support';

describe('event lifecycle · keep open and recently closed events out of housekeeping', () => {
  asCase('invalid', 'A completed event that ended 2 days ago').it('stays in the main list (inside the buffer)', () => {
    expect(isInHousekeeping(event(EventStatus.Completed, 2), NOW)).toBe(false);
  });

  asCase('invalid', 'An upcoming event').it('has no closing or housekeeping date', () => {
    const upcoming = event(EventStatus.Upcoming, -5);
    expect(closedAt(upcoming, NOW)).toBeNull();
    expect(housekeepingAt(upcoming, NOW)).toBeNull();
    expect(isInHousekeeping(upcoming, NOW)).toBe(false);
  });

  asCase('invalid', 'An ongoing event that has not ended').it('is not in housekeeping', () => {
    expect(isInHousekeeping(event(EventStatus.Ongoing, -0.5), NOW)).toBe(false);
  });

  asCase('invalid', 'A cancelled event cancelled yesterday').it('stays in the main list (inside the buffer)', () => {
    expect(isInHousekeeping(event(EventStatus.Cancelled, -10, 1), NOW)).toBe(false);
  });

  asCase('invalid', 'A cancelled event whose planned end is long past but was cancelled today').it(
    'counts from the cancellation, not the planned end',
    () => {
      expect(isInHousekeeping(event(EventStatus.Cancelled, 30, 0), NOW)).toBe(false);
    },
  );
});
