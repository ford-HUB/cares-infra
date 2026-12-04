import { asCase } from '../../../../config/test-case';
import { verificationCodeFor } from '../../../../../src/modules/certificates/services/certificate-verification-code';
import { ISSUED_ID, NUMBER, makeService } from '../certificates-public-support';

describe('certificates public · verify a printed certificate', () => {
  asCase('valid', 'The printed code is derived from the certificate').it('is the number plus 8 upper-case hex of the id', () => {
    expect(verificationCodeFor(NUMBER, ISSUED_ID)).toBe('CERT-2026-000123-7F3A9C21');
  });

  asCase('valid', 'A visitor enters the exact printed code').it('returns the certified name and event', async () => {
    const { service, repository } = makeService();
    const result = await service.verify('CERT-2026-000123-7F3A9C21');
    expect(repository.findByCertificateNumber).toHaveBeenCalledWith(NUMBER);
    expect(result).toEqual({
      certificate_number: NUMBER,
      verification_code: 'CERT-2026-000123-7F3A9C21',
      recipient_name: 'Juan Dela Cruz',
      event_name: 'Coastal Cleanup',
      event_date: '2026-11-20T01:00:00.000Z',
      hours_rendered: 4,
      organization: 'UCLM CARES',
      template_name: 'Volunteer Thanks',
      category: 'participation',
      issued_at: '2026-11-21T02:00:00.000Z',
    });
  });

  asCase('valid', 'A visitor types the code in lower case with spaces').it('still verifies', async () => {
    const { service } = makeService();
    await expect(service.verify('  cert-2026-000123-7f3a9c21 ')).resolves.toMatchObject({
      recipient_name: 'Juan Dela Cruz',
    });
  });
});
