import { setCaseUnit } from '../../../config/test-case';
import { CertificateTemplateCategory } from '../../../../src/infastructures/prisma/common/client';
import type { IssuedCertificateRow } from '../../../../src/modules/certificates/repositories/certificates-repository';
import { CertificatesPublicService } from '../../../../src/modules/certificates/services/certificates-public-service';

setCaseUnit({ module: 'Certificate Module', unit: 'Public Verification', prefix: 'CERT-VERIFY' });

export const ISSUED_ID = '7f3a9c21-e0b4-4d2a-9c11-5a6b7c8d9e0f';
export const NUMBER = 'CERT-2026-000123';

export const ROW = {
  issued_certificate_id: ISSUED_ID,
  certificate_number: NUMBER,
  certificate_deployment_id: 'deployment-id',
  event_id: 7,
  user_id: 'volunteer-user-id',
  recipient_name: 'Juan Dela Cruz',
  event_name: 'Coastal Cleanup',
  event_date: new Date('2026-11-20T01:00:00.000Z'),
  hours_rendered: 4,
  organization: 'UCLM CARES',
  template_name: 'Volunteer Thanks',
  category: CertificateTemplateCategory.PARTICIPATION,
  orientation: 'LANDSCAPE',
  design: {},
  issued_at: new Date('2026-11-21T02:00:00.000Z'),
  claimed_at: null,
  createdAt: new Date('2026-11-21T02:00:00.000Z'),
  updatedAt: new Date('2026-11-21T02:00:00.000Z'),
} as unknown as IssuedCertificateRow;

export function makeService(row: IssuedCertificateRow | null = ROW) {
  const repository = { findByCertificateNumber: jest.fn().mockResolvedValue(row) };
  return { service: new CertificatesPublicService(repository as never), repository };
}

