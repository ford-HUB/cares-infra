import { z } from 'zod';
import { CertificateVerificationResponseSchema } from '../validators/certificates-public-validator';

export type CertificateVerificationDto = z.infer<
  typeof CertificateVerificationResponseSchema
>;
