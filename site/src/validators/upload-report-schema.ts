import { z } from 'zod'
import {
  REPORT_PERIOD_TYPE_ORDER,
  REPORT_SUMMARY_MAX_LENGTH,
  REPORT_TITLE_MAX_LENGTH,
} from '../constants/monthly-report'

/** `2026-08`, from `<input type="month">`, as the server expects. */
const MONTH_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/
/** `2026`: an annual report's period. */
const YEAR_PATTERN = /^\d{4}$/

/** No department (the server files it under the coordinator's own) and no figures. */
export const uploadReportSchema = z
  .object({
    periodType: z.enum(REPORT_PERIOD_TYPE_ORDER),
    title: z
      .string()
      .trim()
      .min(1, 'Give the report a title')
      .max(REPORT_TITLE_MAX_LENGTH, `Keep the title under ${REPORT_TITLE_MAX_LENGTH} characters`),
    // Empty is caught here so it shows with the other field errors; the shape is checked below.
    period: z.string().min(1, 'Pick the reporting period'),
    summary: z
      .string()
      .trim()
      .min(1, 'Summarise the report in a few sentences')
      .max(
        REPORT_SUMMARY_MAX_LENGTH,
        `Keep the summary under ${REPORT_SUMMARY_MAX_LENGTH} characters`,
      ),
  })
  .superRefine((values, ctx) => {
    const annual = values.periodType === 'annual'
    if (!(annual ? YEAR_PATTERN : MONTH_PATTERN).test(values.period)) {
      ctx.addIssue({
        code: 'custom',
        path: ['period'],
        message: annual ? 'Pick the year' : 'Pick the reporting month',
      })
    }
  })

// Attachments live outside the schema; see `useUploadReportForm`.

export type UploadReportFormValues = z.infer<typeof uploadReportSchema>

export const uploadReportDefaultValues: UploadReportFormValues = {
  periodType: 'monthly',
  title: '',
  period: '',
  summary: '',
}
