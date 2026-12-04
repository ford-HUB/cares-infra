import { z } from 'zod';
import {
  AnnualMonthSchema,
  AnnualMonthlyReportSchema,
  AnnualReportQuerySchema,
  AnnualReportResponseSchema,
  AnnualTotalsSchema,
} from '../validators/annual-report-site-validator';

export type AnnualReportQueryDto = z.infer<typeof AnnualReportQuerySchema>;
export type AnnualTotalsDto = z.infer<typeof AnnualTotalsSchema>;
export type AnnualMonthDto = z.infer<typeof AnnualMonthSchema>;
export type AnnualMonthlyReportDto = z.infer<typeof AnnualMonthlyReportSchema>;
export type AnnualReportResponseDto = z.infer<
  typeof AnnualReportResponseSchema
>;
