import { asCase } from '../../../../config/test-case';
import { ATTENDANCE_JOBS } from '../../../../../src/schedulers/jobs/attendance-scheduler';
import {
  ENDED_AT,
  NOW,
  buildAttendanceProcessor,
  buildAttendanceScheduler,
  buildEventsProcessor,
  buildEventsRepository,
  buildSweepRepository,
  buildValidationService,
  eventRow,
  job,
  sqlOf,
} from '../attendance-verdict-support';

describe('attendance verdict · sweep picks events it can still rule (line 29)', () => {
  asCase('valid', 'Ended events with volunteers to rule').it('are returned newest first, 50 at a time', async () => {
    const { repository, prisma } = buildSweepRepository([{ event_id: 9 }, { event_id: 4 }]);
    await expect(repository.findEndedEventIdsWithPending(NOW)).resolves.toEqual([9, 4]);
    const { text, values } = sqlOf(prisma.$queryRaw.mock.calls[0]);
    expect(text).toContain('ORDER BY e.event_ended DESC LIMIT ?');
    expect(values).toEqual([NOW, 50]);
  });

  asCase('valid', 'Volunteers still waiting for their device').it('only count once a reading for the event has landed', async () => {
    const { repository, prisma } = buildSweepRepository();
    await repository.findEndedEventIdsWithPending(NOW);
    const { text } = sqlOf(prisma.$queryRaw.mock.calls[0]);
    expect(text).toContain("a.validation_method = 'AWAITING_SYNC' AND EXISTS ( SELECT 1 FROM \"EventLocationPing\" p");
    // Same match the validator reads readings with.
    expect(text).toContain('p.event_id = e.event_id OR ( p.event_id IS NULL AND p.captured_at BETWEEN e.event_started AND e.event_ended )');
  });

  asCase('valid', 'Events without a geofence').it('are left out of the sweep', async () => {
    const { repository, prisma } = buildSweepRepository();
    await repository.findEndedEventIdsWithPending(NOW);
    const { text } = sqlOf(prisma.$queryRaw.mock.calls[0]);
    expect(text).toContain("e.geojson IS NOT NULL AND e.geojson <> 'null'::jsonb");
  });
});

describe('attendance verdict · ruled right after the event ends (line 31)', () => {
  asCase('valid', 'The status sweep completes events').it('reports which events just ended', async () => {
    const { repository, tx } = buildEventsRepository([{ event_id: 7, event_ended: ENDED_AT }]);
    await expect(repository.advanceStatuses(NOW)).resolves.toEqual({
      ongoing: 2,
      completed: 1,
      endedEvents: [{ eventId: 7, endedAt: ENDED_AT }],
    });
    expect(tx.event.updateMany.mock.calls[0][0]).toEqual(
      expect.objectContaining({ where: expect.objectContaining({ event_id: { in: [7] } }) }),
    );
  });

  asCase('valid', 'An event just ended').it('queues its verdict a minute after the end time', async () => {
    const { scheduler, queue } = buildAttendanceScheduler();
    await scheduler.queueEventVerdict(7, ENDED_AT, NOW);
    expect(queue.add).toHaveBeenCalledWith(
      ATTENDANCE_JOBS.validateEventAttendance,
      { eventId: 7 },
      expect.objectContaining({ jobId: `event-verdict-7-${ENDED_AT.getTime()}`, delay: 30 * 1000, removeOnComplete: true }),
    );
  });

  asCase('valid', 'The status sweep ran late').it('queues the verdict with no delay', async () => {
    const { scheduler, queue } = buildAttendanceScheduler();
    await scheduler.queueEventVerdict(7, new Date('2026-12-04T09:00:00.000Z'), NOW);
    expect(queue.add.mock.calls[0][2]).toEqual(expect.objectContaining({ delay: 0 }));
  });

  asCase('valid', 'The minute status job completes two events').it('queues one verdict per event', async () => {
    const ended = [
      { eventId: 7, endedAt: ENDED_AT },
      { eventId: 8, endedAt: ENDED_AT },
    ];
    const { processor, attendance } = buildEventsProcessor(ended);
    await processor.process(job('advance-event-status'));
    expect(attendance.queueEventVerdict).toHaveBeenCalledTimes(2);
    expect(attendance.queueEventVerdict).toHaveBeenCalledWith(8, ENDED_AT);
  });

  asCase('valid', 'The verdict job runs').it('rules that one event', async () => {
    const { processor, validation } = buildAttendanceProcessor();
    await processor.process(job(ATTENDANCE_JOBS.validateEventAttendance, { eventId: 7 }));
    expect(validation.validateEndedEvent).toHaveBeenCalledWith(7);
    expect(validation.sweepEndedEvents).not.toHaveBeenCalled();
  });

  asCase('valid', 'The event has ended').it('is validated in full', async () => {
    const { service, repository } = buildValidationService(eventRow());
    const summary = await service.validateEndedEvent(7, NOW);
    expect(summary).toEqual(expect.objectContaining({ eventId: 7 }));
    expect(repository.findPendingAttendance).toHaveBeenCalledWith(7, undefined);
  });
});
