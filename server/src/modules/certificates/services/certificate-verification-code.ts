import { portalUrl } from '../../../shared/utils/environment-utils';

/** Hex characters of the certificate's random UUID printed after its number. */
const CODE_LENGTH = 8;

/** e.g. `CERT-2026-000123-7F3A9C21`. */
const TOKEN_PATTERN = /^(CERT-\d{4}-\d{6})-([0-9A-F]{8})$/;

/** Path the portal serves the public verification page on. */
const VERIFY_PATH = '/verify';

/**
 * Certificate numbers are sequential, so the number alone would let anyone walk
 * them and read every recipient's name. The suffix comes from the row's random
 * UUID: unguessable, already stored, and stable for the life of the certificate.
 */
export function verificationCodeFor(
  certificateNumber: string,
  issuedCertificateId: string,
): string {
  const suffix = issuedCertificateId
    .replace(/-/g, '')
    .slice(0, CODE_LENGTH)
    .toUpperCase();
  return `${certificateNumber}-${suffix}`;
}

/** Link the certificate's QR code opens. */
export function verificationUrlFor(code: string): string {
  return `${portalUrl()}${VERIFY_PATH}/${encodeURIComponent(code)}`;
}

/** Null when the text isn't shaped like a verification code. */
export function parseVerificationCode(
  value: string,
): { certificateNumber: string; suffix: string } | null {
  const match = TOKEN_PATTERN.exec(value.trim().toUpperCase());
  if (!match) return null;
  return { certificateNumber: match[1], suffix: match[2] };
}
