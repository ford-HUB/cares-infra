import {
  DeleteObjectCommand,
  GetObjectCommand,
  NoSuchKey,
  NotFound,
  PutObjectCommand,
  S3Client,
  type GetObjectCommandOutput,
} from '@aws-sdk/client-s3';
import { NotFoundException } from '@nestjs/common';

export class S3Service {
  private readonly s3: S3Client;

  constructor() {
    // Neon Object Storage: S3-compatible, path-style addressing.
    this.s3 = new S3Client({
      region: process.env.AWS_REGION,
      endpoint: process.env.AWS_ENDPOINT_URL_S3,
      forcePathStyle: true,
      credentials: {
        accessKeyId: process.env.AWS_ACCESS_KEY as string,
        secretAccessKey: process.env.AWS_SECRET_KEY as string,
      },
    });
  }

  async uploadToS3(
    filename: string,
    buffer: Buffer,
    contentType?: string,
  ): Promise<string> {
    await this.s3.send(
      new PutObjectCommand({
        Bucket: process.env.AWS_BUCKET_NAME,
        Key: filename,
        Body: buffer,
        ...(contentType ? { ContentType: contentType } : {}),
      }),
    );

    return this.buildObjectUrl(filename);
  }

  /** Maps a missing object (rows can outlive objects) to the 404 clients already handle. */
  async getObject(
    keyOrUrl: string,
  ): Promise<{ buffer: Buffer; contentType: string }> {
    const key = this.resolveObjectKey(keyOrUrl);

    let response: GetObjectCommandOutput;
    try {
      response = await this.s3.send(
        new GetObjectCommand({
          Bucket: process.env.AWS_BUCKET_NAME,
          Key: key,
        }),
      );
    } catch (error) {
      if (this.isMissingObject(error)) {
        throw new NotFoundException('File not found');
      }
      throw error;
    }

    const body = response.Body;
    if (!body) {
      throw new NotFoundException('File not found');
    }

    return {
      buffer: Buffer.from(await body.transformToByteArray()),
      contentType: response.ContentType ?? 'application/octet-stream',
    };
  }

  /** `NoSuchKey` on GET, `NotFound` without `s3:ListBucket`; status check as backstop. */
  private isMissingObject(error: unknown): boolean {
    if (error instanceof NoSuchKey || error instanceof NotFound) return true;

    const status = (error as { $metadata?: { httpStatusCode?: number } })
      ?.$metadata?.httpStatusCode;
    return status === 404;
  }

  async getObjectBuffer(keyOrUrl: string): Promise<Buffer> {
    const object = await this.getObject(keyOrUrl);
    return object.buffer;
  }

  /** Accepts a bare key, a path-style URL (`/<bucket>/<key>`), or a legacy AWS virtual-hosted URL. */
  resolveObjectKey(keyOrUrl: string): string {
    const trimmed = keyOrUrl.trim();
    if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
      const path = new URL(trimmed).pathname.replace(/^\//, '');
      const bucketPrefix = `${process.env.AWS_BUCKET_NAME}/`;
      return path.startsWith(bucketPrefix)
        ? path.slice(bucketPrefix.length)
        : path;
    }

    const marker = '.amazonaws.com/';
    const markerIndex = trimmed.indexOf(marker);
    if (markerIndex !== -1) {
      return trimmed.slice(markerIndex + marker.length);
    }

    return trimmed;
  }

  buildObjectUrl(key: string): string {
    const endpoint = (process.env.AWS_ENDPOINT_URL_S3 as string).replace(
      /\/+$/,
      '',
    );
    const bucket = process.env.AWS_BUCKET_NAME as string;
    return `${endpoint}/${bucket}/${key}`;
  }

  async deleteFromS3(filename: string): Promise<void> {
    await this.s3.send(
      new DeleteObjectCommand({
        Bucket: process.env.AWS_BUCKET_NAME,
        Key: this.resolveObjectKey(filename),
      }),
    );
  }
}
