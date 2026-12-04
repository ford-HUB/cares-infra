import { BadRequestException, NotFoundException } from '@nestjs/common';
import { asCase } from '../../../../config/test-case';
import { EventStatus } from '../../../../../src/infastructures/prisma/common/client';
import { CALLER, DAY, buildService, storedEvent } from '../event-reopen-support';

/** A refused re-open changes nothing and tells nobody. */
const expectUntouched = (ctx: ReturnType<typeof buildService>) => {
  expect(ctx.repository.reopenCancelled).not.toHaveBeenCalled();
  expect(ctx.notifications.publishToEventParticipants).not.toHaveBeenCalled();
  expect(ctx.email.enqueue).not.toHaveBeenCalled();
};

describe('events site · re-open a cancelled event — refused', () => {
  asCase('invalid', 'The event does not exist').it('responds not found', async () => {
    const ctx = buildService(null);
    await expect(ctx.service.reopenEvent(CALLER, 99)).rejects.toBeInstanceOf(NotFoundException);
    expectUntouched(ctx);
  });

  asCase('invalid', 'The warning asks for counts of an event that does not exist').it('responds not found', async () => {
    const ctx = buildService(null);
    await expect(ctx.service.getRegisteredCounts(99)).rejects.toBeInstanceOf(NotFoundException);
    expect(ctx.repository.findRegisteredUserIds).not.toHaveBeenCalled();
  });

  asCase('invalid', 'Another operator re-opened the event a moment earlier').it('refuses the second re-open and sends nothing twice', async () => {
    const ctx = buildService(storedEvent(), undefined, { alreadyReopened: true });
    await expect(ctx.service.reopenEvent(CALLER, 7)).rejects.toThrow('This event was already re-opened');
    expect(ctx.notifications.publishToEventParticipants).not.toHaveBeenCalled();
    expect(ctx.email.enqueue).not.toHaveBeenCalled();
  });

  asCase('invalid', 'The event is Upcoming, not cancelled').it('refuses: only cancelled events re-open', async () => {
    const ctx = buildService(storedEvent({ status: EventStatus.Upcoming }));
    await expect(ctx.service.reopenEvent(CALLER, 7)).rejects.toThrow('Only a cancelled event can be re-opened');
    expectUntouched(ctx);
  });

  asCase('invalid', 'The event was cancelled 4 days ago and is in housekeeping').it('refuses the re-open', async () => {
    const ctx = buildService(storedEvent({ updatedAt: new Date(Date.now() - 4 * DAY) }));
    await expect(ctx.service.reopenEvent(CALLER, 7)).rejects.toThrow(
      'This event has moved to housekeeping and can no longer be re-opened',
    );
    expectUntouched(ctx);
  });

  asCase('invalid', 'The cancelled event already ended yesterday').it('refuses: an ended event cannot re-open', async () => {
    const now = Date.now();
    const ctx = buildService(
      storedEvent({ event_started: new Date(now - 2 * DAY), event_ended: new Date(now - DAY) }),
    );
    await expect(ctx.service.reopenEvent(CALLER, 7)).rejects.toThrow(
      'This event has already ended, so it cannot be re-opened',
    );
    expectUntouched(ctx);
  });
});

describe('events site · a cancelled event is read-only until re-opened', () => {
  asCase('invalid', 'Staff saves the edit form of a cancelled event').it('refuses instead of silently re-opening it', async () => {
    const ctx = buildService(storedEvent());
    await expect(ctx.service.updateEvent(CALLER, 7, {} as never)).rejects.toThrow(
      'This event is cancelled. Re-open it before making changes',
    );
    expect(ctx.repository.update).not.toHaveBeenCalled();
  });

  asCase('invalid', 'Staff changes the donation options of a cancelled event').it('refuses, so the housekeeping clock is not reset', async () => {
    const ctx = buildService(storedEvent());
    await expect(ctx.service.updateDonations(CALLER, 7, {} as never)).rejects.toBeInstanceOf(BadRequestException);
    expect(ctx.repository.updateDonations).not.toHaveBeenCalled();
  });
});
