import { autoMock } from '../../../config/layer-harness';
import { setCaseUnit } from '../../../config/test-case';
import { EventsRepository } from '../../../../src/modules/events/repositories/events-repository';
import { EventAttendanceRepository } from '../../../../src/modules/event-attendance/repositories/event-attendance-repository';
import { EventAttendanceValidationService } from '../../../../src/modules/event-attendance/services/event-attendance-validation-service';
import { AttendanceScheduler } from '../../../../src/schedulers/jobs/attendance-scheduler';
import { AttendanceProcessor } from '../../../../src/schedulers/processors/attendance-processor';
import { EventsProcessor } from '../../../../src/schedulers/processors/events-processor';

setCaseUnit({ module: 'Event Attendees Module', unit: 'Attendance Verdict', prefix: 'ATT-VERDICT' });

export const NOW = new Date('2026-12-04T10:00:00.000Z');
export const ENDED_AT = new Date('2026-12-04T09:59:30.000Z');

/** The sweep's SQL as one string, with `?` where a value is bound. */
export function sqlOf(call: unknown[]): { text: string; values: unknown[] } {
  const [strings, ...values] = call as [TemplateStringsArray, ...unknown[]];
  return { text: strings.join('?').replace(/\s+/g, ' '), values };
}

export function buildSweepRepository(rows: { event_id: number }[] = []) {
  const prisma = { $queryRaw: jest.fn(async () => rows) };
  return { repository: new EventAttendanceRepository(prisma as never), prisma };
}

export function buildEventsRepository(ended: { event_id: number; event_ended: Date }[]) {
  const tx = {
    event: {
      findMany: jest.fn(async () => ended),
      updateMany: jest
        .fn()
        .mockResolvedValueOnce({ count: ended.length })
        .mockResolvedValueOnce({ count: 2 }),
    },
  };
  const prisma = { $transaction: jest.fn(async (work: (client: typeof tx) => unknown) => work(tx)) };
  return { repository: new EventsRepository(prisma as never), tx };
}

export function eventRow(overrides: Record<string, unknown> = {}) {
  return {
    event_id: 7,
    title: 'Coastal Cleanup',
    location: 'Pajo',
    organizer_name: 'CARES',
    event_started: new Date('2026-12-04T06:00:00.000Z'),
    event_ended: ENDED_AT,
    geojson: { type: 'Polygon', coordinates: [] },
    area_sqm: 1200,
    ...overrides,
  };
}

export function buildValidationService(event: ReturnType<typeof eventRow> | null) {
  const repository = autoMock<any>({
    findEventForValidation: jest.fn(async () => event),
    findPendingAttendance: jest.fn(async () => []),
  });
  const service = new EventAttendanceValidationService(repository, autoMock<any>(), autoMock<any>(), autoMock<any>());
  return { service, repository };
}

export function buildAttendanceScheduler() {
  const queue = autoMock<any>({ add: jest.fn(async () => ({})) });
  return { scheduler: new AttendanceScheduler(queue, autoMock<any>()), queue };
}

export function buildEventsProcessor(endedEvents: { eventId: number; endedAt: Date }[]) {
  const eventStatus = autoMock<any>({
    sweep: jest.fn(async () => ({ ongoing: 0, completed: endedEvents.length, endedEvents })),
  });
  const attendance = autoMock<any>({ queueEventVerdict: jest.fn(async () => undefined) });
  const recorder = autoMock<any>({ effective: jest.fn(async () => ({ maxRuntimeMs: 60 * 1000 })) });
  const processor = new EventsProcessor(recorder, eventStatus, attendance);
  return { processor, attendance };
}

export function buildAttendanceProcessor() {
  const validation = autoMock<any>({
    validateEndedEvent: jest.fn(async () => ({ eventId: 7, completed: 3, absent: 1, awaitingSync: 2, skipped: 0 })),
    sweepEndedEvents: jest.fn(async () => []),
  });
  const recorder = autoMock<any>();
  const processor = new AttendanceProcessor(recorder, validation);
  return { processor, validation };
}

export const job = (name: string, data: unknown = {}) => ({ name, data, id: `${name}-1`, timestamp: 0 }) as never;
