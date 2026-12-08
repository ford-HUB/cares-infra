import { setCaseUnit } from '../../../config/test-case';
import {
  MonthlyReportStatus,
  ReportPeriodType,
  RoleType,
} from '../../../../src/infastructures/prisma/common/client';
import type { MonthlyReportsRepository } from '../../../../src/modules/monthly-reports/repositories/monthly-reports-repository';
import { MonthlyReportsSiteService } from '../../../../src/modules/monthly-reports/services/monthly-reports-site-service';
import type { S3Service } from '../../../../src/infastructures/s3/s3-service';
import type { NotificationScheduler } from '../../../../src/schedulers/jobs/notification-scheduler';
import type { JwtPayload } from '../../../../src/shared/types/jwt-payload';

setCaseUnit({
  module: 'Monthly Reports Module',
  unit: 'Periodic Report Upload',
  prefix: 'PRD-RPT',
});

/** A one-byte PDF, enough for the upload path. */
export const PDF_DATA_URL = 'data:application/pdf;base64,JQ==';

/** What the Upload Report form sends now: no department, no figures. */
export const submission = (overrides: Record<string, unknown> = {}) => ({
  title: 'CCS Community Extension report',
  period: '2026-11',
  summary: 'Two outreach drives and one tutoring week.',
  documents: [{ file_name: 'report.pdf', content: PDF_DATA_URL }],
  ...overrides,
});

export const COORDINATOR: JwtPayload = {
  sub: 'coordinator-1',
  role: RoleType.COORDINATOR,
} as unknown as JwtPayload;

/** A service over in-memory fakes; `created` holds what was written. */
export function serviceFor(portalDepartment: string | null) {
  const created: Record<string, unknown>[] = [];
  const published: Record<string, unknown>[] = [];

  const row = (input: Record<string, unknown>) => ({
    monthly_report_id: 'report-1',
    reference: input.reference,
    title: input.title,
    period: input.period,
    period_type: input.periodType,
    department: input.department,
    status: MonthlyReportStatus.UNDER_REVIEW,
    summary: input.summary,
    metric_events: 0,
    metric_volunteers: 0,
    metric_service_hours: 0,
    metric_beneficiaries: 0,
    submitted_by_user_id: 'coordinator-1',
    submitted_by_name: 'Ana Reyes',
    submitted_by_email: 'ana@example.test',
    submitted_by_title: input.submittedByTitle,
    submitted_at: new Date('2026-12-08T00:00:00Z'),
    reviewer_user_id: null,
    reviewer_name: null,
    decided_at: null,
    decision_note: null,
    folder_id: null,
    createdAt: new Date('2026-12-08T00:00:00Z'),
    updatedAt: new Date('2026-12-08T00:00:00Z'),
    documents: [],
    trail: [],
  });

  const repository = {
    findUser: jest.fn().mockResolvedValue({
      firstname: 'Ana',
      lastname: 'Reyes',
      portal_department: portalDepartment,
      accounts: [{ email: 'ana@example.test' }],
      role: { type: RoleType.COORDINATOR },
    }),
    highestReferenceSequence: jest.fn().mockResolvedValue(4),
    createReport: jest.fn((input: Record<string, unknown>) => {
      created.push(input);
      return Promise.resolve(row(input));
    }),
    createDocuments: jest.fn().mockResolvedValue(undefined),
    findReport: jest.fn(() =>
      Promise.resolve(row(created[created.length - 1])),
    ),
  };
  const s3 = { uploadToS3: jest.fn().mockResolvedValue(undefined) };
  const notifications = {
    publish: jest.fn((notice: Record<string, unknown>) => {
      published.push(notice);
      return Promise.resolve();
    }),
  };

  const service = new MonthlyReportsSiteService(
    repository as unknown as MonthlyReportsRepository,
    s3 as unknown as S3Service,
    notifications as unknown as NotificationScheduler,
  );

  return { service, repository, created, published };
}

export { ReportPeriodType };
