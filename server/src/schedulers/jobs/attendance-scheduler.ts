import { InjectQueue } from '@nestjs/bullmq';
import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { Queue } from 'bullmq';
import {
  SCHEDULER_QUEUES,
  SchedulerRunRecorder,
  registerQueueSchedulers,
} from '../scheduler-registry';

export const ATTENDANCE_JOBS = {
  validateEndedAttendance: 'validate-ended-attendance',
  validateEventAttendance: 'validate-event-attendance',
} as const;

/** Lets the last live uploads land before the ruling. */
export const EVENT_VERDICT_DELAY_MS = 60 * 1000;

export interface EventVerdictJobData {
  eventId: number;
}

/** Uploads rule their own volunteer; this sweep catches the rest after the event. */
@Injectable()
export class AttendanceScheduler implements OnModuleInit {
  private readonly logger = new Logger(AttendanceScheduler.name);

  constructor(
    @InjectQueue(SCHEDULER_QUEUES.attendance)
    private readonly queue: Queue,
    private readonly recorder: SchedulerRunRecorder,
  ) {}

  async onModuleInit(): Promise<void> {
    await registerQueueSchedulers(
      this.queue,
      SCHEDULER_QUEUES.attendance,
      this.recorder,
      this.logger,
    );
  }

  /**
   * One-off ruling a minute after the event ends. The id carries the end time,
   * so an event moved and ended again gets a fresh job; the five-minute sweep
   * still catches anything this misses.
   */
  async queueEventVerdict(
    eventId: number,
    endedAt: Date,
    now = new Date(),
  ): Promise<void> {
    const data: EventVerdictJobData = { eventId };
    await this.queue.add(ATTENDANCE_JOBS.validateEventAttendance, data, {
      jobId: `event-verdict-${eventId}-${endedAt.getTime()}`,
      delay: Math.max(
        0,
        endedAt.getTime() + EVENT_VERDICT_DELAY_MS - now.getTime(),
      ),
      attempts: 3,
      backoff: { type: 'exponential', delay: 30 * 1000 },
      removeOnComplete: true,
      removeOnFail: { count: 50 },
    });
  }
}
