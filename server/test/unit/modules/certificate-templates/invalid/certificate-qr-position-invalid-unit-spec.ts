import { asCase } from '../../../../config/test-case';
import { CertificateDesignSchema } from '../../../../../src/modules/certificate-templates/validators/certificate-templates-site-validator';
import { TEXT_LAYOUT, designWith } from '../certificate-qr-position-support';

describe('Certificate QR position', () => {
  describe('Saving a template', () => {
    asCase('invalid', 'Client sends a QR position off the sheet').it.each([
      { label: 'left of the sheet', qr: { x: -1, y: 50 } },
      { label: 'right of the sheet', qr: { x: 101, y: 50 } },
      { label: 'above the sheet', qr: { x: 50, y: -1 } },
      { label: 'below the sheet', qr: { x: 50, y: 101 } },
    ])('refuses a QR $label', ({ qr }) => {
      expect(
        CertificateDesignSchema.safeParse(designWith({ ...TEXT_LAYOUT, qr }))
          .success,
      ).toBe(false);
    });

    asCase('invalid', 'Client sends a malformed QR position').it.each([
      { label: 'text coordinates', qr: { x: '12', y: '90' } },
      { label: 'a missing axis', qr: { x: 12 } },
      { label: 'a null position', qr: null },
    ])('refuses $label', ({ qr }) => {
      expect(
        CertificateDesignSchema.safeParse(designWith({ ...TEXT_LAYOUT, qr }))
          .success,
      ).toBe(false);
    });

    asCase('invalid', 'Client sends a QR position without the text blocks').it(
      'still requires every text block position',
      () => {
        expect(
          CertificateDesignSchema.safeParse(
            designWith({ qr: { x: 12, y: 90 } }),
          ).success,
        ).toBe(false);
      },
    );
  });

  describe('QR design and colour', () => {
    asCase('invalid', 'Client sends a QR design the app cannot draw').it.each([
      { label: 'an unknown design', value: 'logo' },
      { label: 'a design in the wrong case', value: 'Dots' },
      { label: 'a number', value: 2 },
      { label: 'null', value: null },
    ])('refuses $label', ({ value }) => {
      expect(
        CertificateDesignSchema.safeParse({
          ...designWith(TEXT_LAYOUT),
          qr_design: value,
        }).success,
      ).toBe(false);
    });

    asCase(
      'invalid',
      'Client sends a QR colour outside the scannable choices',
    ).it.each([
      { label: 'a named colour', value: 'red' },
      { label: 'a hex colour', value: '#ffff00' },
      { label: 'null', value: null },
    ])('refuses $label', ({ value }) => {
      expect(
        CertificateDesignSchema.safeParse({
          ...designWith(TEXT_LAYOUT),
          qr_color: value,
        }).success,
      ).toBe(false);
    });
  });
});
