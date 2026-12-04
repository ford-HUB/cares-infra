import { asCase } from '../../../../config/test-case';
import { EventStatus } from '../../../../../src/infastructures/prisma/common/client';
import { CALLER, CONTACTS, DAY, HOUR, buildService, storedEvent } from '../event-reopen-support';

describe('events site · re-open a cancelled event', () => {
  asCase('valid', 'A cancelled event that has not started yet').it('goes back to Upcoming', async () => {
    const { service, repository } = buildService(storedEvent());
    const result = await service.reopenEvent(CALLER, 7);
    expect(repository.reopenCancelled).toHaveBeenCalledWith(7, EventStatus.Upcoming);
    expect(result.status).toBe(EventStatus.Upcoming);
  });

  asCase('valid', 'A cancelled event that started an hour ago and ends later today').it('goes back to Ongoing', async () => {
    const now = Date.now();
    const event = storedEvent({ event_started: new Date(now - HOUR), event_ended: new Date(now + 3 * HOUR) });
    const { service, repository } = buildService(event);
    await service.reopenEvent(CALLER, 7);
    expect(repository.reopenCancelled).toHaveBeenCalledWith(7, EventStatus.Ongoing);
  });

  asCase('valid', 'Two participants are registered', 'Each is emailed').it('queues one re-open email per participant with the schedule', async () => {
    const { service, email } = buildService(storedEvent());
    await service.reopenEvent(CALLER, 7);
    expect(email.enqueue).toHaveBeenCalledTimes(CONTACTS.length);
    expect(email.enqueue).toHaveBeenCalledWith(
      expect.objectContaining({
        to: 'ana.volunteer@example.com',
        template: 'event-reopened.html',
        subject: 'Good news: Coastal Clean-up Drive is back on',
        data: expect.objectContaining({
          username: 'Ana',
          title: 'Coastal Clean-up Drive',
          location: 'Talisay Beach, Cebu',
          starts: expect.any(String),
          ends: expect.any(String),
        }),
      }),
    );
  });

  asCase('valid', 'The event is re-opened').it('sends the participants a "back on" notice', async () => {
    const { service, notifications } = buildService(storedEvent());
    await service.reopenEvent(CALLER, 7);
    expect(notifications.publishToEventParticipants).toHaveBeenCalledTimes(1);
    const [eventId, notices] = notifications.publishToEventParticipants.mock.calls[0];
    expect(eventId).toBe(7);
    expect(notices.volunteers.title).toBe('Coastal Clean-up Drive is back on');
    expect(notices.beneficiaries.dedupeKey).toMatch(/^event-reopened:7:/);
  });

  asCase('valid', 'The event is re-opened').it('records the status change in the audit log', async () => {
    const { service, audit } = buildService(storedEvent());
    await service.reopenEvent(CALLER, 7);
    expect(audit.record).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'event.reopened',
        changes: [{ field: 'status', before: EventStatus.Cancelled, after: EventStatus.Upcoming }],
        metadata: { emailed: '2' },
      }),
    );
  });

  asCase('valid', 'Nobody is registered for the cancelled event').it('re-opens it without sending email', async () => {
    const { service, repository, email } = buildService(storedEvent({ participants: 0 }), []);
    await service.reopenEvent(CALLER, 7);
    expect(repository.reopenCancelled).toHaveBeenCalledTimes(1);
    expect(email.enqueue).not.toHaveBeenCalled();
  });

  asCase('valid', 'One volunteer and one accepted beneficiary are registered').it('counts both for the re-open warning', async () => {
    const { service } = buildService(storedEvent());
    await expect(service.getRegisteredCounts(7)).resolves.toEqual({ volunteers: 1, beneficiaries: 1 });
  });

  asCase('valid', 'A cancelled event that ends in a few minutes').it('can still be re-opened', async () => {
    const now = Date.now();
    const event = storedEvent({ event_started: new Date(now - DAY), event_ended: new Date(now + 5 * 60 * 1000) });
    const { service, repository } = buildService(event);
    await service.reopenEvent(CALLER, 7);
    expect(repository.reopenCancelled).toHaveBeenCalledWith(7, EventStatus.Ongoing);
  });
});
