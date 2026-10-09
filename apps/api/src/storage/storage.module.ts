import { Global, Module } from '@nestjs/common';
import { loadStorageConfig } from './storage-config';
import { STORAGE_CONFIG } from './storage.tokens';
import { StorageService } from './storage.service';

@Global()
@Module({
  providers: [
    {
      provide: STORAGE_CONFIG,
      useFactory: () => loadStorageConfig(),
    },
    StorageService,
  ],
  exports: [StorageService, STORAGE_CONFIG],
})
export class StorageModule {}
