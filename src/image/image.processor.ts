import { Processor, WorkerHost, OnWorkerEvent } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import { QUEUE_NAMES, IMAGE_JOBS } from '../constants/queue.constants';

interface ResizeData {
  sourcePath: string;
  outputPath: string;
  width: number;
  height: number;
  quality?: number;
}

interface ThumbnailData {
  sourcePath: string;
  width: number;
  height: number;
}

interface OptimizeData {
  sourcePath: string;
  quality: number;
}

@Processor(QUEUE_NAMES.IMAGE, { concurrency: 2 })
export class ImageProcessor extends WorkerHost {
  private readonly logger = new Logger(ImageProcessor.name);

  async process(job: Job): Promise<unknown> {
    switch (job.name) {
      case IMAGE_JOBS.RESIZE:
        return this.handleResize(job as Job<ResizeData>);
      case IMAGE_JOBS.GENERATE_THUMBNAIL:
        return this.handleThumbnail(job as Job<ThumbnailData>);
      case IMAGE_JOBS.OPTIMIZE:
        return this.handleOptimize(job as Job<OptimizeData>);
      default:
        throw new Error(`Unknown image job: ${job.name}`);
    }
  }

  private async handleResize(
    job: Job<ResizeData>,
  ): Promise<{ outputPath: string; size: string }> {
    const { sourcePath, outputPath, width, height, quality = 90 } = job.data;

    this.logger.log(`Resizing ${sourcePath} → ${width}x${height}`);

    await job.updateProgress(10);
    await this.simulateWork(50);
    await job.updateProgress(40);

    await this.simulateWork(200);
    await job.updateProgress(80);

    await this.simulateWork(30);
    await job.updateProgress(100);

    return {
      outputPath,
      size: `${width}x${height}@${quality}%`,
    };
  }

  private async handleThumbnail(
    job: Job<ThumbnailData>,
  ): Promise<{ thumbnailPath: string }> {
    const { sourcePath, width, height } = job.data;

    await job.updateProgress(30);
    await this.simulateWork(100);
    await job.updateProgress(100);

    return { thumbnailPath: `${sourcePath}_${width}x${height}_thumb.jpg` };
  }

  private async handleOptimize(
    job: Job<OptimizeData>,
  ): Promise<{ savedBytes: number }> {
    const { sourcePath, quality } = job.data;

    await job.updateProgress(50);
    await this.simulateWork(150);
    await job.updateProgress(100);

    this.logger.log(`Optimized ${sourcePath} at quality=${quality}`);
    return { savedBytes: Math.floor(Math.random() * 50000) + 10000 };
  }

  private simulateWork(ms: number): Promise<void> {
    return new Promise((r) => setTimeout(r, ms));
  }

  @OnWorkerEvent('failed')
  onFailed(job: Job | undefined, error: Error): void {
    this.logger.error(`Image job ${job?.id} failed: ${error.message}`);
  }
}
