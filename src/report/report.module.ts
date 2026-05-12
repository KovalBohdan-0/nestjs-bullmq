import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { QUEUE_NAMES } from '../constants/queue.constants';
import { ReportService } from './report.service';
import { ReportProcessor } from './report.processor';
import { ReportController } from './report.controller';

@Module({
  imports: [
    BullModule.registerQueue({
      name: QUEUE_NAMES.REPORT,
      defaultJobOptions: {
        attempts: 3,
        backoff: { type: 'exponential', delay: 5000 },
        removeOnComplete: { count: 20 },
        removeOnFail: { count: 100 },
      },
    }),
  ],
  providers: [ReportService, ReportProcessor],
  controllers: [ReportController],
  exports: [ReportService],
})
export class ReportModule {}
