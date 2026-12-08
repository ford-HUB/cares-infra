import { BadRequestException } from '@nestjs/common';
import { asCase } from '../../../../config/test-case';
import { SubmitMonthlyReportSchema } from '../../../../../src/modules/monthly-reports/validators/monthly-reports-site-validator';
import {
  COORDINATOR,
  serviceFor,
  submission,
} from '../periodic-report-support';

describe('Periodic report upload', () => {
  describe('Period by report type', () => {
    asCase(
      'invalid',
      'Client sends a period that does not fit the type',
    ).it.each([
      {
        label: 'a year on a monthly report',
        period_type: 'MONTHLY',
        period: '2026',
      },
      {
        label: 'a month on an annual report',
        period_type: 'ANNUAL',
        period: '2026-11',
      },
      { label: 'a month 13', period_type: 'MONTHLY', period: '2026-13' },
      { label: 'a two-digit year', period_type: 'ANNUAL', period: '26' },
      { label: 'an empty period', period_type: 'ANNUAL', period: '' },
    ])('refuses $label', ({ period_type, period }) => {
      expect(
        SubmitMonthlyReportSchema.safeParse(submission({ period_type, period }))
          .success,
      ).toBe(false);
    });

    asCase('invalid', 'Client sends an unknown report type').it.each([
      'QUARTERLY',
      'annual',
      null,
    ])('refuses %p', (period_type) => {
      expect(
        SubmitMonthlyReportSchema.safeParse(
          submission({ period_type, period: '2026' }),
        ).success,
      ).toBe(false);
    });

    asCase('invalid', 'Client sends a department that is not a college').it(
      'refuses it',
      () => {
        expect(
          SubmitMonthlyReportSchema.safeParse(submission({ department: 'XYZ' }))
            .success,
        ).toBe(false);
      },
    );
  });

  describe('Coordinator without a college', () => {
    asCase(
      'invalid',
      'Coordinator whose profile has no college uploads a report',
    ).it.each([
      { label: 'no department', profile: null },
      { label: 'a blank department', profile: '   ' },
      {
        label: 'a department reports are not filed under',
        profile: 'Registrar',
      },
    ])('refuses it when the profile has $label', async ({ profile }) => {
      const { service, repository } = serviceFor(profile);
      await expect(
        service.submitReport(
          COORDINATOR,
          SubmitMonthlyReportSchema.parse(submission({ department: 'CCS' })),
        ),
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(repository.createReport).not.toHaveBeenCalled();
    });
  });
});
