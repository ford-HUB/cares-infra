import { z } from 'zod';
import { ReportDepartment } from '../../../infastructures/prisma/common/client';
import {
  CategoryActivitySchema,
  DepartmentActivitySchema,
  STATISTICS_ALL,
  TopEventSchema,
} from './statistics-site-validator';

/** Earliest year the picker offers when there is no older activity. */
export const ANNUAL_REPORT_MIN_YEAR = 2020;
export const ANNUAL_REPORT_TOP_EVENTS = 10;

export const AnnualReportQuerySchema = z
  .object({
    /** Organizer calendar year; defaults to the current one. */
    year: z.coerce
      .number()
      .int()
      .min(ANNUAL_REPORT_MIN_YEAR)
      .max(2100)
      .optional(),
    /** Director only; ignored for coordinators. */
    department: z.string().trim().max(160).default(STATISTICS_ALL),
  })
  .strict();

export const AnnualTotalsSchema = z.object({
  /** Not cancelled, started in the year and already ended. */
  events_held: z.number(),
  /** Started in the year but not ended yet (ongoing or upcoming). */
  events_scheduled: z.number(),
  events_cancelled: z.number(),
  registrations: z.number(),
  attended: z.number(),
  absent: z.number(),
  /** Percent, one decimal. */
  attendance_rate: z.number(),
  service_hours: z.number(),
  /** Distinct volunteers with a completed attendance in the year. */
  active_volunteers: z.number(),
  /** Volunteer accounts created in the year. */
  new_volunteers: z.number(),
  /** CONFIRMED donations to the year's events. */
  donations_confirmed: z.number(),
  /** Whole pesos. */
  donations_amount: z.number(),
  /** Summed from APPROVED monthly reports. */
  beneficiaries_reported: z.number(),
});

export const AnnualMonthSchema = z.object({
  period: z.string(),
  label: z.string(),
  events_held: z.number(),
  registrations: z.number(),
  attended: z.number(),
  service_hours: z.number(),
  donations_amount: z.number(),
  reports_approved: z.number(),
  reports_pending: z.number(),
  reports_returned: z.number(),
});

export const AnnualMonthlyReportSchema = z.object({
  monthly_report_id: z.string(),
  reference: z.string(),
  title: z.string(),
  period: z.string(),
  department: z.enum(ReportDepartment),
  events: z.number(),
  volunteers: z.number(),
  service_hours: z.number(),
  beneficiaries: z.number(),
  submitted_by_name: z.string(),
  reviewer_name: z.string().nullable(),
  decided_at: z.iso.datetime().nullable(),
});

export const AnnualReportResponseSchema = z.object({
  year: z.number(),
  /** Null means every department. */
  department: z.string().nullable(),
  /** Newest first; always includes the current year. */
  available_years: z.array(z.number()),
  totals: AnnualTotalsSchema,
  months: z.array(AnnualMonthSchema),
  categories: z.array(CategoryActivitySchema),
  /** Empty when scoped to one department. */
  departments: z.array(DepartmentActivitySchema),
  top_events: z.array(TopEventSchema),
  /** APPROVED monthly reports only, by period. */
  approved_reports: z.array(AnnualMonthlyReportSchema),
  generated_at: z.iso.datetime(),
});
