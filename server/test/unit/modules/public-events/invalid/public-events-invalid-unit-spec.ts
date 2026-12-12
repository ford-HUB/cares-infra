import { NotFoundException } from '@nestjs/common';
import { asCase } from '../../../../config/test-case';
import { EventIdParamSchema } from '../../../../../src/modules/events/validators/events-site-validator';
import { NOW, eventRow, serviceWith } from '../public-events-support';

describe('Public Happening Now', () => {
  describe('Event photos', () => {
    asCase(
      'invalid',
      'Visitor asks for the photo of an event the page does not list',
    ).it('answers 404 without reading storage', async () => {
      const { service, s3 } = serviceWith({ listed: null });

      await expect(
        service.getEventImage(99, undefined, NOW),
      ).rejects.toBeInstanceOf(NotFoundException);
      expect(s3.getObject).not.toHaveBeenCalled();
    });

    asCase(
      'invalid',
      'Visitor asks for the photo of a listed event with no images',
    ).it('answers 404', async () => {
      const { service, s3 } = serviceWith({ listed: eventRow({ images: [] }) });

      await expect(
        service.getEventImage(1, undefined, NOW),
      ).rejects.toBeInstanceOf(NotFoundException);
      expect(s3.getObject).not.toHaveBeenCalled();
    });

    asCase('invalid', 'Visitor sends a non-numeric event id').it(
      'is rejected by the id param schema',
      () => {
        expect(EventIdParamSchema.safeParse('abc').success).toBe(false);
        expect(EventIdParamSchema.safeParse('0').success).toBe(false);
      },
    );
  });
});
