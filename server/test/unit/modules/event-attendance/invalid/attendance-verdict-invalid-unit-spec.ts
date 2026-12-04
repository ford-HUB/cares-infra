import { asCase } from '../../../../config/test-case';
import { NOW, buildEventsProcessor, buildEventsRepository, buildValidationService, eventRow } from '../attendance-verdict-support';

describe('attendance verdict · nothing to rule', () => {
  asCase('invalid', 'The event was moved later before its verdict ran').it('is left for its new end time', async () => {
    const { service, repository } = buildValidationService(eventRow({ event_ended: new Date('2026-12-04T12:00:00.000Z') }));
    await expect(service.validateEndedEvent(7, NOW)).resolves.toBeNull();
    expect(repository.findPendingAttendance).not.toHaveBeenCalled();
  });

  asCase('invalid', 'The event was deleted before its verdict ran').it('does nothing', async () => {
    const { service, repository } = buildValidationService(null);
    await expect(service.validateEndedEvent(7, NOW)).resolves.toBeNull();
    expect(repository.findPendingAttendance).not.toHaveBeenCalled();
  });

  asCase('invalid', 'No event ended this minute').it('queues no verdict', async () => {
    const { processor, attendance } = buildEventsProcessor([]);
    await processor.process({ name: 'advance-event-status', data: {}, id: 'x', timestamp: 0 } as never);
    expect(attendance.queueEventVerdict).not.toHaveBeenCalled();
  });

  asCase('invalid', "Queueing one event's verdict fails").it('still queues the rest', async () => {
    const ended = [7, 8, 9].map((eventId) => ({ eventId, endedAt: NOW }));
    const { processor, attendance } = buildEventsProcessor(ended);
    attendance.queueEventVerdict.mockRejectedValueOnce(new Error('Redis connection lost'));
    await expect(
      processor.process({ name: 'advance-event-status', data: {}, id: 'x', timestamp: 0 } as never),
    ).resolves.toBeUndefined();
    expect(attendance.queueEventVerdict).toHaveBeenCalledTimes(3);
  });

  asCase('invalid', 'No event has reached its end').it('completes nothing', async () => {
    const { repository, tx } = buildEventsRepository([]);
    await expect(repository.advanceStatuses(NOW)).resolves.toEqual(
      expect.objectContaining({ completed: 0, endedEvents: [] }),
    );
    expect(tx.event.updateMany.mock.calls[0][0].where.event_id).toEqual({ in: [] });
  });
});
