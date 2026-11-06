import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { DemarchesModule } from '../demarches/demarches.module';
import { DemoModule } from '../demo/demo.module';
import { DocumentsModule } from '../documents/documents.module';
import { EmbeddingsModule } from '../embeddings/embeddings.module';
import { ANSWER_MODEL, UnavailableAnswerModel } from './answer-model';
import { AskActionStore } from './ask-action-store';
import { AskActionsService } from './ask-actions.service';
import { AskController } from './ask.controller';
import { AskService } from './ask.service';
import { HttpChatAnswerModel } from './http-chat-answer.model';
import { loadLlmConfig } from './llm-config';

@Module({
  imports: [
    AuthModule,
    EmbeddingsModule,
    DocumentsModule,
    DemarchesModule,
    DemoModule,
  ],
  controllers: [AskController],
  providers: [
    AskService,
    AskActionStore,
    AskActionsService,
    {
      provide: ANSWER_MODEL,
      useFactory: () => {
        const config = loadLlmConfig();
        return config
          ? new HttpChatAnswerModel(config)
          : new UnavailableAnswerModel();
      },
    },
  ],
})
export class AskModule {}
