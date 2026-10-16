import { createHash, createHmac } from 'node:crypto';
import type { StorageConfig } from './storage-config';

/**
 * Client S3 path-style minimal (Put / Get / Copy / Delete / ensure bucket / URL présignée GET).
 * Pas de SDK AWS : pnpm trustPolicy bloquait l'install ; MinIO parle S3.
 */
export class S3CompatibleClient {
  constructor(private readonly config: StorageConfig) {}

  async ensureBucket(): Promise<void> {
    const url = this.bucketUrl();
    const head = await this.signedRequest('HEAD', url, {});
    if (head.ok) {
      return;
    }
    const create = await this.signedRequest('PUT', url, {});
    if (!create.ok && create.status !== 409) {
      throw new Error(
        `Failed to ensure bucket ${this.config.bucket}: ${create.status}`,
      );
    }
  }

  async putObject(
    key: string,
    body: Buffer,
    contentType: string,
  ): Promise<void> {
    const url = this.objectUrl(key);
    const res = await this.signedRequest('PUT', url, {
      body,
      headers: {
        'content-type': contentType,
        'content-length': String(body.length),
      },
      payloadHash: sha256Hex(body),
    });
    if (!res.ok) {
      throw new Error(`MinIO PutObject failed: ${res.status}`);
    }
  }

  /** CopyObject côté serveur : les octets ne transitent pas par l'API. */
  async copyObject(sourceKey: string, targetKey: string): Promise<void> {
    const url = this.objectUrl(targetKey);
    const res = await this.signedRequest('PUT', url, {
      headers: {
        'x-amz-copy-source': `/${this.config.bucket}/${encodeKey(sourceKey)}`,
      },
    });
    if (!res.ok) {
      throw new Error(`MinIO CopyObject failed: ${res.status}`);
    }
  }

  async getObject(key: string): Promise<Buffer> {
    const res = await this.signedRequest('GET', this.objectUrl(key), {});
    if (!res.ok) {
      throw new Error(`MinIO GetObject failed: ${res.status}`);
    }
    return Buffer.from(await res.arrayBuffer());
  }

  async deleteObject(key: string): Promise<void> {
    const url = this.objectUrl(key);
    const res = await this.signedRequest('DELETE', url, {});
    if (!res.ok && res.status !== 404) {
      throw new Error(`MinIO DeleteObject failed: ${res.status}`);
    }
  }

  presignGetObject(key: string, expiresInSeconds: number): string {
    const url = new URL(this.objectUrl(key));
    const now = new Date();
    const amzDate = toAmzDate(now);
    const dateStamp = amzDate.slice(0, 8);
    const credential = `${this.config.accessKey}/${dateStamp}/${this.config.region}/s3/aws4_request`;

    url.searchParams.set('X-Amz-Algorithm', 'AWS4-HMAC-SHA256');
    url.searchParams.set('X-Amz-Credential', credential);
    url.searchParams.set('X-Amz-Date', amzDate);
    url.searchParams.set('X-Amz-Expires', String(expiresInSeconds));
    url.searchParams.set('X-Amz-SignedHeaders', 'host');

    const canonicalQuery = [...url.searchParams.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`)
      .join('&');

    const canonicalRequest = [
      'GET',
      url.pathname,
      canonicalQuery,
      `host:${url.host}\n`,
      'host',
      'UNSIGNED-PAYLOAD',
    ].join('\n');

    const stringToSign = [
      'AWS4-HMAC-SHA256',
      amzDate,
      `${dateStamp}/${this.config.region}/s3/aws4_request`,
      sha256Hex(canonicalRequest),
    ].join('\n');

    const signature = hmacHex(this.signingKey(dateStamp), stringToSign);
    url.searchParams.set('X-Amz-Signature', signature);
    return url.toString();
  }

  private bucketUrl(): string {
    return `${this.config.endpoint}/${this.config.bucket}`;
  }

  private objectUrl(key: string): string {
    return `${this.config.endpoint}/${this.config.bucket}/${encodeKey(key)}`;
  }

  private async signedRequest(
    method: string,
    rawUrl: string,
    options: {
      body?: Buffer;
      headers?: Record<string, string>;
      payloadHash?: string;
    },
  ): Promise<Response> {
    const url = new URL(rawUrl);
    const now = new Date();
    const amzDate = toAmzDate(now);
    const dateStamp = amzDate.slice(0, 8);
    const payloadHash = options.payloadHash ?? sha256Hex(options.body ?? '');

    const headers: Record<string, string> = {
      host: url.host,
      'x-amz-content-sha256': payloadHash,
      'x-amz-date': amzDate,
      ...options.headers,
    };

    const signedHeaderNames = Object.keys(headers)
      .map((h) => h.toLowerCase())
      .sort();
    const canonicalHeaders = signedHeaderNames
      .map((name) => {
        const value = Object.entries(headers).find(
          ([k]) => k.toLowerCase() === name,
        )?.[1];
        return `${name}:${(value ?? '').trim()}\n`;
      })
      .join('');
    const signedHeaders = signedHeaderNames.join(';');

    const canonicalQuery = [...url.searchParams.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(
        ([key, value]) =>
          `${encodeURIComponent(key)}=${encodeURIComponent(value)}`,
      )
      .join('&');

    const canonicalRequest = [
      method,
      url.pathname,
      canonicalQuery,
      canonicalHeaders,
      signedHeaders,
      payloadHash,
    ].join('\n');

    const stringToSign = [
      'AWS4-HMAC-SHA256',
      amzDate,
      `${dateStamp}/${this.config.region}/s3/aws4_request`,
      sha256Hex(canonicalRequest),
    ].join('\n');

    const signature = hmacHex(this.signingKey(dateStamp), stringToSign);
    headers.authorization = [
      `AWS4-HMAC-SHA256 Credential=${this.config.accessKey}/${dateStamp}/${this.config.region}/s3/aws4_request`,
      `SignedHeaders=${signedHeaders}`,
      `Signature=${signature}`,
    ].join(', ');

    return fetch(url, {
      method,
      headers,
      body: options.body ? new Uint8Array(options.body) : undefined,
    });
  }

  private signingKey(dateStamp: string): Buffer {
    const kDate = hmac(`AWS4${this.config.secretKey}`, dateStamp);
    const kRegion = hmac(kDate, this.config.region);
    const kService = hmac(kRegion, 's3');
    return hmac(kService, 'aws4_request');
  }
}

function encodeKey(key: string): string {
  return key
    .split('/')
    .map((part) => encodeURIComponent(part))
    .join('/');
}

function sha256Hex(data: string | Buffer): string {
  return createHash('sha256').update(data).digest('hex');
}

function hmac(key: string | Buffer, data: string): Buffer {
  return createHmac('sha256', key).update(data, 'utf8').digest();
}

function hmacHex(key: Buffer, data: string): string {
  return createHmac('sha256', key).update(data, 'utf8').digest('hex');
}

function toAmzDate(date: Date): string {
  return date
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d{3}Z$/, 'Z');
}
