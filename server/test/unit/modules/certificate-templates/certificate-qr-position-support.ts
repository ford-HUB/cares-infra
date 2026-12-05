import { setCaseUnit } from '../../../config/test-case';

setCaseUnit({
  module: 'Certificate Module',
  unit: 'Certificate QR Position',
  prefix: 'CERT-QR',
});

export const TEXT_LAYOUT = {
  headline: { x: 50, y: 25 },
  title: { x: 50, y: 43 },
  body: { x: 50, y: 58 },
  seal: { x: 50, y: 73 },
  signatures: { x: 50, y: 88 },
};

/** A design as the customizer saves it, with the QR moved off the signatures. */
export const designWith = (layout: object) => ({
  accent: 'sky',
  frame: 'plain',
  layout,
  headline: 'Certificate of Participation',
  body: 'This certifies that {{recipient}} took part in {{event}} held on {{date}}.',
  show_seal: false,
});

/** The same design as the app receives it on an issued certificate. */
export const issuedDesignWith = (layout: object) => ({
  ...designWith(layout),
  title: 'Community Participation',
  body: 'This certifies that Ana Reyes took part in Coastal Cleanup held on 4 December 2026.',
  images: [],
  signatories: [],
});
