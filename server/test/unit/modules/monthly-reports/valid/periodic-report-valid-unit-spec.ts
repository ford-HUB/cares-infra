import { asCase } from '../../../../config/test-case';
import {
  ListMonthlyReportsQuerySchema,
  SubmitMonthlyReportSchema,
} from '../../../../../src/modules/monthly-reports/validators/monthly-reports-site-validator';
import {
  COORDINATOR,
  ReportPeriodType,
  serviceFor,
  submission,
} from '../periodic-report-support';

describe('Periodic report upload', () => {
  describe('Submitting', () => {
    asCase('valid', 'Coordinator uploads a monthly report without figures').it(
      'accepts it, as a monthly report by default',
      () => {
        const parsed = SubmitMonthlyReportSchema.parse(submission());
        expect(parsed.period_type).toBe(ReportPeriodType.MONTHLY);
        expect(parsed.metrics).toBeUndefined();
        expect(parsed.department).toBeUndefined();
      },
    );

    asCase('valid', 'Coordinator uploads an annual report').it(
      'accepts a YYYY period for an annual report',
      () => {
        const parsed = SubmitMonthlyReportSchema.parse(
          submission({ period_type: 'ANNUAL', period: '2026' }),
        );
        expect(parsed.period_type).toBe(ReportPeriodType.ANNUAL);
        expect(parsed.period).toBe('2026');
      },
    );

    asCase('valid', 'An older portal still sends department and figures').it(
      'still accepts them',
      () => {
        expect(
          SubmitMonthlyReportSchema.safeParse(
            submission({
              department: 'CBA',
              metrics: {
                events: 1,
                volunteers: 2,
                service_hours: 3,
                beneficiaries: 4,
              },
            }),
          ).success,
        ).toBe(true);
      },
    );

    asCase('valid', 'Director lists only annual reports').it(
      'accepts the period type and a year filter',
      () => {
        const parsed = ListMonthlyReportsQuerySchema.parse({
          period_type: 'ANNUAL',
          period: '2026',
        });
        expect(parsed.period_type).toBe(ReportPeriodType.ANNUAL);
      },
    );
  });

  describe("Filing under the coordinator's college", () => {
    asCase('valid', 'Coordinator from CCS uploads a report').it.each([
      { profile: 'CCS', expected: 'CCS' },
      { profile: 'College of Computer Studies', expected: 'CCS' },
      { profile: 'College of Business and Accountancy', expected: 'CBA' },
    ])(
      'files a "$profile" coordinator\'s report under $expected',
      async ({ profile, expected }) => {
        const { service, created } = serviceFor(profile);
        await service.submitReport(
          COORDINATOR,
          SubmitMonthlyReportSchema.parse(submission()),
        );
        expect(created[0].department).toBe(expected);
        expect(created[0].submittedByTitle).toBe(profile);
      },
    );

    asCase(
      'valid',
      "A request names another college than the coordinator's",
    ).it("ignores it and files under the coordinator's own", async () => {
      const { service, created } = serviceFor('CCS');
      await service.submitReport(
        COORDINATOR,
        SubmitMonthlyReportSchema.parse(submission({ department: 'CNAHS' })),
      );
      expect(created[0].department).toBe('CCS');
    });

    asCase('valid', 'Coordinator uploads without figures').it(
      'stores zero for every figure',
      async () => {
        const { service, created } = serviceFor('CCS');
        await service.submitReport(
          COORDINATOR,
          SubmitMonthlyReportSchema.parse(submission()),
        );
        expect(created[0].metrics).toEqual({
          events: 0,
          volunteers: 0,
          serviceHours: 0,
          beneficiaries: 0,
        });
      },
    );
  });

  describe('Annual reports', () => {
    asCase('valid', 'Coordinator uploads an annual report').it(
      'stores it as annual with an AR reference and tells the director',
      async () => {
        const { service, repository, created, published } = serviceFor('CCS');
        const result = await service.submitReport(
          COORDINATOR,
          SubmitMonthlyReportSchema.parse(
            submission({ period_type: 'ANNUAL', period: '2026' }),
          ),
        );
        expect(created[0].periodType).toBe(ReportPeriodType.ANNUAL);
        expect(repository.highestReferenceSequence).toHaveBeenCalledWith(
          'AR',
          expect.any(Number),
        );
        expect(String(created[0].reference)).toMatch(/^AR-\d{4}-005$/);
        expect(result.period_type).toBe(ReportPeriodType.ANNUAL);
        expect(published[0].title).toBe(
          'CCS 2026 annual report awaits your review',
        );
        expect(published[0].href).toBe('/admin/annual-report');
      },
    );

    asCase('valid', 'Coordinator uploads a monthly report').it(
      'keeps the MR reference and the monthly link',
      async () => {
        const { service, created, published } = serviceFor('CCS');
        await service.submitReport(
          COORDINATOR,
          SubmitMonthlyReportSchema.parse(submission()),
        );
        expect(created[0].periodType).toBe(ReportPeriodType.MONTHLY);
        expect(String(created[0].reference)).toMatch(/^MR-\d{4}-005$/);
        expect(published[0].href).toBe('/admin/monthly-reports');
      },
    );
  });
});
