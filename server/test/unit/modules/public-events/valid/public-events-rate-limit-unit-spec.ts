import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { Agent, type Server } from 'node:http';
import request from 'supertest';
import { asCase } from '../../../../config/test-case';
import { HttpExceptionFilter } from '../../../../../src/shared/filters/http-exception-filter';
import { EventsSiteController } from '../../../../../src/modules/events/controllers/events-site-controller';
import { EventsPublicModule } from '../../../../../src/modules/events/modules/events-public-module';
import { EventsRepository } from '../../../../../src/modules/events/repositories/events-repository';
import { EventsPublicService } from '../../../../../src/modules/events/services/events-public-service';
import {
  PUBLIC_FEED_RATE_LIMIT,
  PUBLIC_IMAGE_RATE_LIMIT,
  PUBLIC_RATE_LIMIT_MESSAGE,
} from '../../../../../src/modules/events/validators/events-public-validator';
import '../public-events-support';

/** Keep-alive: a socket per request exhausts Windows ephemeral ports. */
const agent = new Agent({ keepAlive: true });

async function publicEventsApp(): Promise<INestApplication> {
  const moduleRef = await Test.createTestingModule({
    imports: [EventsPublicModule],
  })
    .overrideProvider(EventsRepository)
    .useValue({})
    .overrideProvider(EventsPublicService)
    .useValue({
      getHappeningNow: jest
        .fn()
        .mockResolvedValue({ ongoing: [], upcoming: [] }),
      getEventImage: jest
        .fn()
        .mockResolvedValue({ etag: '"a"', notModified: true }),
    })
    .compile();
  const app = moduleRef.createNestApplication();
  app.setGlobalPrefix('api');
  app.useGlobalFilters(new HttpExceptionFilter());
  await app.init();
  return app;
}

/** Nest types the HTTP server as `any`. */
const server = (app: INestApplication) => app.getHttpServer() as Server;

async function statuses(app: INestApplication, path: string, times: number) {
  const codes: number[] = [];
  for (let i = 0; i < times; i += 1) {
    const res = await request(server(app)).get(path).agent(agent);
    codes.push(res.status);
  }
  return codes;
}

describe('Public Happening Now', () => {
  describe('Rate limit', () => {
    let app: INestApplication;

    beforeEach(async () => {
      app = await publicEventsApp();
    });

    afterEach(async () => {
      await app.close();
    });

    asCase('valid', 'One client keeps reloading the Happening Now feed').it(
      'serves the per-minute allowance, then answers 429',
      async () => {
        const path = '/api/v1/public-events/happening-now';
        const codes = await statuses(app, path, PUBLIC_FEED_RATE_LIMIT);
        expect(codes.every((code) => code === 200)).toBe(true);

        const over = await request(server(app)).get(path).agent(agent);
        expect(over.status).toBe(429);
        expect(over.body).toEqual({
          ok: false,
          message: PUBLIC_RATE_LIMIT_MESSAGE,
        });
        expect(over.headers['retry-after-public']).toBeDefined();
      },
    );

    asCase('valid', 'One client keeps requesting event photos').it(
      'has its own, larger allowance, then answers 429',
      async () => {
        const path = '/api/v1/public-events/1/image';
        const codes = await statuses(app, path, PUBLIC_IMAGE_RATE_LIMIT);
        expect(codes.every((code) => code === 304)).toBe(true);

        const over = await request(server(app)).get(path).agent(agent);
        expect(over.status).toBe(429);
      },
      30_000,
    );

    asCase('valid', 'Signed-in event routes').it(
      'are not rate limited (no throttler guard)',
      () => {
        const guards = (Reflect.getMetadata(
          '__guards__',
          EventsSiteController,
        ) ?? []) as unknown[];
        expect(guards).toHaveLength(0);
      },
    );
  });
});
