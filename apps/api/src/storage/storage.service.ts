import { Inject, Injectable } from '@nestjs/common';
import { S3CompatibleClient } from './s3-compatible.client';
import type { StorageConfig } from './storage-config';
import { STORAGE_CONFIG } from './storage.tokens';

@Injectable()
export class StorageService {
  private readonly client: S3CompatibleClient;
  private bucketReady: Promise<void> | null = null;

  constructor(@Inject(STORAGE_CONFIG) private readonly config: StorageConfig) {
    this.client = new S3CompatibleClient(config);
  }

  async putObject(
    key: string,
    body: Buffer,
    contentType: string,
  ): Promise<void> {
    await this.ensureBucketOnce();
    await this.client.putObject(key, body, contentType);
  }

  async copyObject(sourceKey: string, targetKey: string): Promise<void> {
    await this.ensureBucketOnce();
    await this.client.copyObject(sourceKey, targetKey);
  }

  /** Octets lus côté API pour la lecture du Document — jamais renvoyés au web. */
  async getObject(key: string): Promise<Buffer> {
    return this.client.getObject(key);
  }

  async deleteObject(key: string): Promise<void> {
    await this.client.deleteObject(key);
  }

  /** URL présignée courte — ne pas logger. */
  presignGetObject(key: string): { url: string; expiresAt: Date } {
    const expiresAt = new Date(
      Date.now() + this.config.downloadTtlSeconds * 1000,
    );
    const url = this.client.presignGetObject(
      key,
      this.config.downloadTtlSeconds,
    );
    return { url, expiresAt };
  }

  private ensureBucketOnce(): Promise<void> {
    this.bucketReady ??= this.client.ensureBucket();
    return this.bucketReady;
  }
}
