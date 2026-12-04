import { Processor } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import { EventAttendanceValidationService } from '../../modules/event-attendance/services/event-attendance-validation-service';
import {
  ATTENDANCE_JOBS,
  type EventVerdictJobData,
} from '../jobs/attendance-scheduler';
import { SCHEDULER_QUEUES, SchedulerRunRecorder } from '../scheduler-registry';
import { CatalogedProcessor } from './base-processor';

@Processor(SCHEDULER_QUEUES.attendance)
export class AttendanceProcessor extends CatalogedProcessor {
  protected readonly logger = new Logger(AttendanceProcessor.name);

  constructor(
    protected readonly recorder: SchedulerRunRecorder,
    private readonly validation: EventAttendanceValidationService,
  ) {
    super();
  }

  async process(job: Job): Promise<void> {
    if (job.name === ATTENDANCE_JOBS.validateEventAttendance) {
      await this.ruleEvent(job as Job<EventVerdictJobData>);
      return;
    }
    if (job.name !== ATTENDANCE_JOBS.validateEndedAttendance) {
      this.logger.warn(`unknown attendance job "${job.name}" ignored`);
      return;
    }

    await this.withRuntimeCap(job, async () => {
      const summaries = await this.validation.sweepEndedEvents();
      if (summaries.length === 0) {
        await this.note(job, 'No finished events with pending volunteers');
        return;
      }
      for (const one of summaries) {
        await this.note(
          job,
          `event ${one.eventId}: ${one.completed} completed, ${one.absent} absent, ${one.awaitingSync} awaiting sync${one.skipped ? `, ${one.skipped} skipped (no geofence)` : ''}`,
        );
      }
    });
  }

  /** Right after one event ends; a failure retries, then the sweep takes over. */
  private async ruleEvent(job: Job<EventVerdictJobData>): Promise<void> {
    const summary = await this.validation.validateEndedEvent(job.data.eventId);
    if (!summary) return;
    this.logger.log(
      `event ${summary.eventId} ruled at its end: ${summary.completed} completed, ${summary.absent} absent, ${summary.awaitingSync} awaiting sync`,
    );
  }
}
