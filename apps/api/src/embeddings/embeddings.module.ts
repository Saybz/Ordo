import { Module } from '@nestjs/common';
import { loadEmbeddingConfig } from './embedding-config';
import { HttpPageEmbedder } from './http-page-embedder';
import { PAGE_EMBEDDER, DisabledPageEmbedder } from './page-embedder';
import { PageEmbeddingsService } from './page-embeddings.service';

@Module({
  providers: [
    PageEmbeddingsService,
    {
      provide: PAGE_EMBEDDER,
      useFactory: () => {
        const config = loadEmbeddingConfig();
        return config
          ? new HttpPageEmbedder(config)
          : new DisabledPageEmbedder();
      },
    },
  ],
  exports: [PageEmbeddingsService],
})
export class EmbeddingsModule {}
