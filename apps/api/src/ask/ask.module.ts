import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { EmbeddingsModule } from '../embeddings/embeddings.module';
import { ANSWER_MODEL, UnavailableAnswerModel } from './answer-model';
import { AskController } from './ask.controller';
import { AskService } from './ask.service';
import { HttpChatAnswerModel } from './http-chat-answer.model';
import { loadLlmConfig } from './llm-config';

@Module({
  imports: [AuthModule, EmbeddingsModule],
  controllers: [AskController],
  providers: [
    AskService,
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
