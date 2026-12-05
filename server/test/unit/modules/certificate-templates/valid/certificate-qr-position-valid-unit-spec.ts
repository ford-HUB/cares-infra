import { asCase } from '../../../../config/test-case';
import {
  CERTIFICATE_QR_COLORS,
  CERTIFICATE_QR_DESIGNS,
  CertificateDesignSchema,
} from '../../../../../src/modules/certificate-templates/validators/certificate-templates-site-validator';
import { toDesignDto } from '../../../../../src/modules/certificate-templates/services/certificate-design-mapper';
import type { StoredCertificateDesign } from '../../../../../src/modules/certificate-templates/dto/certificate-templates-site-dto';
import { IssuedDesignResponseSchema } from '../../../../../src/modules/certificates/validators/certificates-mobile-validator';
import {
  TEXT_LAYOUT,
  designWith,
  issuedDesignWith,
} from '../certificate-qr-position-support';

describe('Certificate QR position', () => {
  describe('Saving a template', () => {
    asCase('valid', 'Operator places the QR in the customizer').it(
      'keeps the QR position with the layout',
      () => {
        const parsed = CertificateDesignSchema.parse(
          designWith({ ...TEXT_LAYOUT, qr: { x: 12, y: 90 } }),
        );
        expect(parsed.layout.qr).toEqual({ x: 12, y: 90 });
      },
    );

    asCase('valid', 'A template saved before the QR could move').it(
      'accepts a layout without a QR position',
      () => {
        const parsed = CertificateDesignSchema.parse(designWith(TEXT_LAYOUT));
        expect(parsed.layout.qr).toBeUndefined();
      },
    );

    asCase('valid', 'Operator places the QR on the sheet edges').it.each([
      { x: 0, y: 0 },
      { x: 100, y: 100 },
    ])('accepts the QR at $x%, $y%', (qr) => {
      expect(
        CertificateDesignSchema.safeParse(designWith({ ...TEXT_LAYOUT, qr }))
          .success,
      ).toBe(true);
    });
  });

  describe('Serving an issued certificate to the app', () => {
    asCase(
      'valid',
      'Volunteer opens a certificate whose template placed the QR',
    ).it('sends the QR position to the app', () => {
      const parsed = IssuedDesignResponseSchema.parse(
        issuedDesignWith({ ...TEXT_LAYOUT, qr: { x: 12, y: 90 } }),
      );
      expect(parsed.layout.qr).toEqual({ x: 12, y: 90 });
    });

    asCase(
      'valid',
      'Volunteer opens a certificate issued before the QR could move',
    ).it('sends no QR position, so the app keeps it bottom-right', () => {
      const parsed = IssuedDesignResponseSchema.parse(
        issuedDesignWith(TEXT_LAYOUT),
      );
      expect(parsed.layout).not.toHaveProperty('qr');
    });
  });

  describe('QR design and colour', () => {
    asCase('valid', 'Operator picks a QR design').it.each(
      CERTIFICATE_QR_DESIGNS.map((qr_design) => ({ qr_design })),
    )('keeps the $qr_design design', ({ qr_design }) => {
      const parsed = CertificateDesignSchema.parse({
        ...designWith(TEXT_LAYOUT),
        qr_design,
      });
      expect(parsed.qr_design).toBe(qr_design);
    });

    asCase('valid', 'Operator picks a QR colour').it.each(
      CERTIFICATE_QR_COLORS.map((qr_color) => ({ qr_color })),
    )('keeps the $qr_color colour', ({ qr_color }) => {
      const parsed = CertificateDesignSchema.parse({
        ...designWith(TEXT_LAYOUT),
        qr_color,
      });
      expect(parsed.qr_color).toBe(qr_color);
    });

    asCase('valid', 'A template saved before QR designs existed').it(
      'leaves the design and colour unset, so the plain black square prints',
      () => {
        const parsed = CertificateDesignSchema.parse(designWith(TEXT_LAYOUT));
        expect(parsed.qr_design).toBeUndefined();
        expect(parsed.qr_color).toBeUndefined();
      },
    );

    asCase(
      'valid',
      'Volunteer opens a certificate whose template picked a QR design',
    ).it('sends the design and colour to the app', () => {
      const parsed = IssuedDesignResponseSchema.parse({
        ...issuedDesignWith(TEXT_LAYOUT),
        qr_design: 'rounded',
        qr_color: 'accent',
      });
      expect(parsed.qr_design).toBe('rounded');
      expect(parsed.qr_color).toBe('accent');
    });

    asCase('valid', 'A stored design is served to the portal or the app').it(
      'carries the design and colour through, and adds nothing when unset',
      () => {
        const stored = {
          ...designWith(TEXT_LAYOUT),
          images: [],
        } as unknown as StoredCertificateDesign;

        const styled = toDesignDto(
          { ...stored, qr_design: 'dots', qr_color: 'accent' },
          'template-id',
        );
        expect(styled.qr_design).toBe('dots');
        expect(styled.qr_color).toBe('accent');

        const plain = toDesignDto(stored, 'template-id');
        expect(plain).not.toHaveProperty('qr_design');
        expect(plain).not.toHaveProperty('qr_color');
      },
    );
  });
});
