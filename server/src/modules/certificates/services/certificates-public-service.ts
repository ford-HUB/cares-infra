import { Injectable, NotFoundException } from '@nestjs/common';
import type { CertificateVerificationDto } from '../dto/certificates-public-dto';
import { CertificatesRepository } from '../repositories/certificates-repository';
import {
  parseVerificationCode,
  verificationCodeFor,
} from './certificate-verification-code';

type Category = CertificateVerificationDto['category'];

/** One message for every miss, so a probe can't tell a real number from a wrong suffix. */
const NOT_FOUND_MESSAGE =
  'No certificate matches this code. Check the code printed under the QR and try again.';

@Injectable()
export class CertificatesPublicService {
  constructor(private readonly repository: CertificatesRepository) {}

  async verify(code: string): Promise<CertificateVerificationDto> {
    const parsed = parseVerificationCode(code);
    if (!parsed) throw new NotFoundException(NOT_FOUND_MESSAGE);

    const row = await this.repository.findByCertificateNumber(
      parsed.certificateNumber,
    );
    if (!row) throw new NotFoundException(NOT_FOUND_MESSAGE);

    const expected = verificationCodeFor(
      row.certificate_number,
      row.issued_certificate_id,
    );
    if (expected !== `${parsed.certificateNumber}-${parsed.suffix}`) {
      throw new NotFoundException(NOT_FOUND_MESSAGE);
    }

    return {
      certificate_number: row.certificate_number,
      verification_code: expected,
      recipient_name: row.recipient_name,
      event_name: row.event_name,
      event_date: row.event_date.toISOString(),
      hours_rendered: row.hours_rendered,
      organization: row.organization,
      template_name: row.template_name,
      category: row.category.toLowerCase() as Category,
      issued_at: row.issued_at.toISOString(),
    };
  }
}
