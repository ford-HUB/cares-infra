import { z } from 'zod';
import { CERTIFICATE_CATEGORIES } from '../../certificate-templates/validators/certificate-templates-site-validator';

/** Shape is checked in the service so a malformed code reads as "not found", not a 400. */
export const CertificateVerificationCodeParamSchema = z
  .string()
  .trim()
  .min(1, 'A verification code is required')
  .max(64, 'A verification code is at most 64 characters');

/** Only what the printed certificate already shows. */
export const CertificateVerificationResponseSchema = z.object({
  certificate_number: z.string(),
  verification_code: z.string(),
  recipient_name: z.string(),
  event_name: z.string(),
  event_date: z.iso.datetime(),
  hours_rendered: z.number(),
  organization: z.string(),
  template_name: z.string(),
  category: z.enum(CERTIFICATE_CATEGORIES),
  issued_at: z.iso.datetime(),
});
