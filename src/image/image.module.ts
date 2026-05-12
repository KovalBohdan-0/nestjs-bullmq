import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { QUEUE_NAMES } from '../constants/queue.constants';
import { ImageService } from './image.service';
import { ImageProcessor } from './image.processor';
import { ImageController } from './image.controller';

@Module({
  imports: [
    BullModule.registerQueue({
      name: QUEUE_NAMES.IMAGE,
      defaultJobOptions: {
        attempts: 2,
        backoff: { type: 'fixed', delay: 5000 },
        removeOnComplete: { count: 50 },
        removeOnFail: { count: 200 },
      },
    }),
  ],
  providers: [ImageService, ImageProcessor],
  controllers: [ImageController],
  exports: [ImageService],
})
export class ImageModule {}
