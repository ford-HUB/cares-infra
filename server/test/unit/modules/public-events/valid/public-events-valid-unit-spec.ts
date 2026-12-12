import { asCase } from '../../../../config/test-case';
import { HappeningNowResponseSchema } from '../../../../../src/modules/events/validators/events-public-validator';
import {
  EventStatus,
  NOW,
  eventRow,
  repositoryWithPrismaSpy,
  serviceWith,
} from '../public-events-support';

describe('Public Happening Now', () => {
  describe('Listing', () => {
    asCase('valid', 'Visitor opens Happening Now while events are running').it(
      'returns ongoing and upcoming events with poster details only',
      async () => {
        const { service } = serviceWith({
          ongoing: [eventRow()],
          upcoming: [
            eventRow({
              event_id: 2,
              title: 'Mangrove Planting',
              event_started: new Date('2026-12-15T22:00:00Z'),
              event_ended: new Date('2026-12-16T03:00:00Z'),
              images: [],
            }),
          ],
        });

        const result = HappeningNowResponseSchema.parse(
          await service.getHappeningNow(NOW),
        );

        expect(result.ongoing).toEqual([
          {
            event_id: 1,
            title: 'Coastal Clean-Up Drive',
            summary: 'Volunteers clear plastic along the shoreline.',
            organizer_name: 'College of Teacher Education',
            department: null,
            location: 'Barangay Looc, Mandaue City',
            event_started: '2026-12-12T00:00:00.000Z',
            event_ended: '2026-12-12T05:00:00.000Z',
            participants: 64,
            max_participants: 80,
            has_image: true,
          },
        ]);
        expect(result.upcoming).toHaveLength(1);
        expect(result.upcoming[0].has_image).toBe(false);
        // Stored image URLs never leave the server.
        expect(JSON.stringify(result)).not.toContain('storage.example');
      },
    );

    asCase('valid', 'Visitor opens Happening Now on a quiet day').it(
      'returns two empty lists, so the page can say nothing is happening',
      async () => {
        const { service } = serviceWith({});
        await expect(service.getHappeningNow(NOW)).resolves.toEqual({
          ongoing: [],
          upcoming: [],
        });
      },
    );

    asCase('valid', 'An event has a long, multi-paragraph description').it(
      'shows only the first paragraph, cut on a word with an ellipsis',
      async () => {
        const long = `${'Plant and tag mangrove propagules '.repeat(10)}\n\nSecond paragraph.`;
        const { service } = serviceWith({
          ongoing: [eventRow({ description: long })],
        });

        const [event] = (await service.getHappeningNow(NOW)).ongoing;

        expect(event.summary.length).toBeLessThanOrEqual(221);
        expect(event.summary.endsWith('…')).toBe(true);
        expect(event.summary).not.toContain('Second paragraph');
        expect(event.summary).not.toMatch(/\s…$/);
      },
    );
  });

  describe('What the public may see', () => {
    asCase('valid', 'Cancelled and department-only events exist').it(
      'queries exclude cancelled events and School events narrowed to one department',
      async () => {
        const { repository, queries } = repositoryWithPrismaSpy();

        await repository.findPublicOngoing(NOW, 20);
        await repository.findPublicUpcoming(NOW, 10);

        const [ongoing, upcoming] = queries();
        for (const query of [ongoing, upcoming]) {
          expect(query.where.status).toEqual({ not: EventStatus.Cancelled });
          expect(JSON.stringify(query.where.AND)).toContain('All Departments');
          expect(Object.keys(query.select)).not.toEqual(
            expect.arrayContaining(['attendances', 'geojson']),
          );
        }
        expect(ongoing.where.event_started).toEqual({ lte: NOW });
        expect(ongoing.where.event_ended).toEqual({ gt: NOW });
        expect(upcoming.where.event_started).toEqual({ gt: NOW });
        expect(ongoing.take).toBe(20);
        expect(upcoming.take).toBe(10);
      },
    );

    asCase('valid', "Visitor loads a listed event's photo").it(
      'streams the first image with an ETag',
      async () => {
        const { service, s3 } = serviceWith({ listed: eventRow() });

        const image = await service.getEventImage(1, undefined, NOW);

        expect(s3.getObject).toHaveBeenCalledWith(
          'https://storage.example/cares/events/1-photo.jpg',
        );
        expect(image).toMatchObject({
          notModified: false,
          contentType: 'image/jpeg',
        });
        expect(image.etag).toMatch(/^"[0-9a-f]{40}"$/);
      },
    );

    asCase('valid', 'Browser revalidates a photo it already has').it(
      'answers 304 from the stored key without reading storage',
      async () => {
        const { service, s3 } = serviceWith({ listed: eventRow() });
        const { etag } = await service.getEventImage(1, undefined, NOW);
        s3.getObject.mockClear();

        for (const header of [etag, `W/${etag}`, `"other", ${etag}`, '*']) {
          await expect(service.getEventImage(1, header, NOW)).resolves.toEqual({
            etag,
            notModified: true,
          });
        }
        expect(s3.getObject).not.toHaveBeenCalled();
      },
    );

    asCase('valid', 'The event gets a new photo').it(
      'changes the ETag, so browsers fetch the new one',
      async () => {
        const first = serviceWith({ listed: eventRow() });
        const { etag } = await first.service.getEventImage(1, undefined, NOW);
        const second = serviceWith({
          listed: eventRow({
            images: ['https://storage.example/cares/events/1-new.jpg'],
          }),
        });

        const image = await second.service.getEventImage(1, etag, NOW);

        expect(image.notModified).toBe(false);
        expect(image.etag).not.toBe(etag);
        expect(second.s3.getObject).toHaveBeenCalledTimes(1);
      },
    );
  });
});
