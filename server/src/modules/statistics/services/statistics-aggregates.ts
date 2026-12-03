import { AttendanceStatus } from '../../../infastructures/prisma/common/client';
import type {
  CategoryActivityDto,
  DepartmentActivityDto,
  TopEventDto,
} from '../dto/statistics-site-dto';
import type {
  StatisticsAttendance,
  StatisticsEvent,
} from '../repositories/statistics-repository';

/** Pure roll-ups shared by the statistics page and the annual report. */

/** Label for events with no college. */
export const UNASSIGNED_DEPARTMENT = 'All Departments';

export function rate(numerator: number, denominator: number): number {
  return denominator > 0
    ? Math.round((numerator / denominator) * 1000) / 10
    : 0;
}

export function round(value: number): number {
  return Math.round(value * 10) / 10;
}

export function isCompleted(row: StatisticsAttendance): boolean {
  return row.status === AttendanceStatus.COMPLETED;
}

export function hoursOf(row: StatisticsAttendance): number {
  return isCompleted(row) ? (row.hours_rendered ?? 0) : 0;
}

/** Volunteers with at least one completed attendance. */
export function activeVolunteerIds(events: StatisticsEvent[]): Set<string> {
  const ids = new Set<string>();
  for (const event of events) {
    for (const row of event.attendances) {
      if (isCompleted(row)) ids.add(row.user_id);
    }
  }
  return ids;
}

export function categoryActivity(
  events: StatisticsEvent[],
): CategoryActivityDto[] {
  const groups = new Map<string, CategoryActivityDto>();
  for (const event of events) {
    const name = event.category.trim() || 'Others';
    const key = name.toLowerCase();
    const group = groups.get(key) ?? {
      category: name,
      events: 0,
      registrations: 0,
      outcomes: { completed: 0, pending: 0, absent: 0 },
    };
    group.events += 1;
    for (const row of event.attendances) {
      group.registrations += 1;
      if (row.status === AttendanceStatus.COMPLETED) {
        group.outcomes.completed += 1;
      } else if (row.status === AttendanceStatus.ABSENT) {
        group.outcomes.absent += 1;
      } else {
        group.outcomes.pending += 1;
      }
    }
    groups.set(key, group);
  }
  return [...groups.values()].sort((a, b) => b.events - a.events);
}

/** Most attended first, registrations breaking ties. */
export function topEvents(
  events: StatisticsEvent[],
  limit: number,
): TopEventDto[] {
  return events
    .map((event) => ({
      event_id: event.event_id,
      title: event.title,
      category: event.category,
      date: event.event_started.toISOString(),
      registrations: event.attendances.length,
      attended: event.attendances.filter(isCompleted).length,
      service_hours: round(
        event.attendances.reduce((sum, row) => sum + hoursOf(row), 0),
      ),
    }))
    .sort(
      (a, b) => b.attended - a.attended || b.registrations - a.registrations,
    )
    .slice(0, limit);
}

/** By the event's department as written. */
export function departmentActivity(
  events: StatisticsEvent[],
): DepartmentActivityDto[] {
  const groups = new Map<string, DepartmentActivityDto>();
  for (const event of events) {
    const name = event.department?.trim() || UNASSIGNED_DEPARTMENT;
    const key = name.toLowerCase();
    const group = groups.get(key) ?? {
      department: name,
      events: 0,
      registrations: 0,
      attended: 0,
      service_hours: 0,
    };
    group.events += 1;
    group.registrations += event.attendances.length;
    group.attended += event.attendances.filter(isCompleted).length;
    group.service_hours = round(
      group.service_hours +
        event.attendances.reduce((sum, row) => sum + hoursOf(row), 0),
    );
    groups.set(key, group);
  }
  return [...groups.values()].sort((a, b) => b.attended - a.attended);
}
