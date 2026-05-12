import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { QUEUE_NAMES, REPORT_JOBS } from '../constants/queue.constants';

@Injectable()
export class ReportService implements OnModuleInit {
  private readonly logger = new Logger(ReportService.name);

  constructor(
    @InjectQueue(QUEUE_NAMES.REPORT) private readonly reportQueue: Queue,
  ) {}

  async onModuleInit(): Promise<void> {
    await this.scheduleWeeklyReport();
    await this.scheduleDailyExport();
  }

  private async scheduleWeeklyReport(): Promise<void> {
    await this.reportQueue.add(
      REPORT_JOBS.GENERATE_PDF,
      { type: 'weekly-summary', recipients: ['admin@example.com'] },
      {
        repeat: {
          pattern: '0 8 * * 1', // Every Monday at 08:00
        },
        jobId: 'weekly-pdf-report', // Stable ID prevents duplicates
      },
    );
    this.logger.log('Weekly PDF report scheduled (Mon 08:00)');
  }

  private async scheduleDailyExport(): Promise<void> {
    await this.reportQueue.add(
      REPORT_JOBS.EXPORT_CSV,
      { exportType: 'daily-transactions', format: 'csv' },
      {
        repeat: {
          pattern: '0 2 * * *', // Every day at 02:00
        },
        jobId: 'daily-csv-export',
      },
    );
    this.logger.log('Daily CSV export scheduled (02:00)');
  }

  async queueOnDemandReport(userId: string, type: string): Promise<string> {
    const job = await this.reportQueue.add(
      REPORT_JOBS.GENERATE_PDF,
      { type, userId, onDemand: true },
      {
        priority: 2,
        attempts: 2,
        delay: 5000,
      },
    );
    this.logger.log(`On-demand report job ${job.id} queued for user ${userId}`);
    return job.id as string;
  }

  async listRepeatableJobs() {
    return this.reportQueue.getRepeatableJobs();
  }

  async removeRepeatableJob(key: string): Promise<void> {
    await this.reportQueue.removeRepeatableByKey(key);
    this.logger.warn(`Removed repeatable job: ${key}`);
  }
}
