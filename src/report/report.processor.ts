import { Processor, WorkerHost, OnWorkerEvent } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import { QUEUE_NAMES, REPORT_JOBS } from '../constants/queue.constants';

interface PdfReportData {
  type: string;
  userId?: string;
  recipients?: string[];
  onDemand?: boolean;
}

interface CsvExportData {
  exportType: string;
  format: string;
}

@Processor(QUEUE_NAMES.REPORT, { concurrency: 1 })
export class ReportProcessor extends WorkerHost {
  private readonly logger = new Logger(ReportProcessor.name);

  async process(job: Job): Promise<unknown> {
    switch (job.name) {
      case REPORT_JOBS.GENERATE_PDF:
        return this.handlePdfReport(job as Job<PdfReportData>);
      case REPORT_JOBS.EXPORT_CSV:
        return this.handleCsvExport(job as Job<CsvExportData>);
      default:
        throw new Error(`Unknown report job: ${job.name}`);
    }
  }

  private async handlePdfReport(
    job: Job<PdfReportData>,
  ): Promise<{ filePath: string; generatedAt: string }> {
    this.logger.log(`Generating PDF report: ${job.data.type}`);

    await job.updateProgress(10);
    await this.simulateWork(300);
    await job.updateProgress(40);

    await this.simulateWork(400);
    await job.updateProgress(80);

    await this.simulateWork(100);
    await job.updateProgress(100);

    const filePath = `reports/${job.data.type}-${Date.now()}.pdf`;
    return { filePath, generatedAt: new Date().toISOString() };
  }

  private async handleCsvExport(
    job: Job<CsvExportData>,
  ): Promise<{ filePath: string; rowCount: number }> {
    this.logger.log(`Exporting CSV: ${job.data.exportType}`);

    await job.updateProgress(25);
    await this.simulateWork(500);
    await job.updateProgress(75);
    await this.simulateWork(100);
    await job.updateProgress(100);

    return {
      filePath: `exports/${job.data.exportType}-${Date.now()}.csv`,
      rowCount: Math.floor(Math.random() * 10000) + 500,
    };
  }

  private simulateWork(ms: number): Promise<void> {
    return new Promise((r) => setTimeout(r, ms));
  }

  @OnWorkerEvent('completed')
  onCompleted(job: Job, result: unknown): void {
    this.logger.log(`Report job ${job.id} done → ${JSON.stringify(result)}`);
  }

  @OnWorkerEvent('failed')
  onFailed(job: Job | undefined, error: Error): void {
    this.logger.error(`Report job ${job?.id} failed: ${error.message}`);
  }
}
