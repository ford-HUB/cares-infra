/** e.g. `CERT-2026-000123-7F3A9C21`. */
export const CERTIFICATE_CODE_PATTERN = /^CERT-\d{4}-\d{6}-[0-9A-F]{8}$/

export const CERTIFICATE_CODE_PLACEHOLDER = 'CERT-2026-000123-7F3A9C21'

export function normalizeCertificateCode(value: string): string {
  return value.trim().toUpperCase()
}
