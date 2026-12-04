import { EventStatus } from '../../../infastructures/prisma/common/client';

/** Closed events stay in the main list this long before moving to housekeeping. */
export const HOUSEKEEPING_BUFFER_DAYS = 3;
const HOUSEKEEPING_BUFFER_MS = HOUSEKEEPING_BUFFER_DAYS * 24 * 60 * 60 * 1000;

interface LifecycleFields {
  status: EventStatus;
  event_ended: Date;
  updatedAt: Date;
}

/** A stale `status` still reads Upcoming/Ongoing until the sweep runs; the end time decides. */
export function isCompletedEvent(
  event: Pick<LifecycleFields, 'status' | 'event_ended'>,
  now: number = Date.now(),
): boolean {
  return (
    event.status === EventStatus.Completed ||
    (event.status !== EventStatus.Cancelled &&
      event.event_ended.getTime() < now)
  );
}

/**
 * When the event closed: its end for a completed event, its last change for a
 * cancelled one (no edits land after it reaches housekeeping, so it holds still).
 */
export function closedAt(
  event: LifecycleFields,
  now: number = Date.now(),
): Date | null {
  if (event.status === EventStatus.Cancelled) return event.updatedAt;
  return isCompletedEvent(event, now) ? event.event_ended : null;
}

export function housekeepingAt(
  event: LifecycleFields,
  now: number = Date.now(),
): Date | null {
  const closed = closedAt(event, now);
  return closed ? new Date(closed.getTime() + HOUSEKEEPING_BUFFER_MS) : null;
}

export function isInHousekeeping(
  event: LifecycleFields,
  now: number = Date.now(),
): boolean {
  const at = housekeepingAt(event, now);
  return at !== null && at.getTime() <= now;
}
