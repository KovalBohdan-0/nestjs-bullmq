import { Injectable, Logger } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { QUEUE_NAMES, IMAGE_JOBS } from '../constants/queue.constants';
import { ResizeImageDto } from './dto/resize-image.dto';

@Injectable()
export class ImageService {
  private readonly logger = new Logger(ImageService.name);

  constructor(
    @InjectQueue(QUEUE_NAMES.IMAGE) private readonly imageQueue: Queue,
  ) {}

  async queueResize(dto: ResizeImageDto): Promise<string> {
    const job = await this.imageQueue.add(IMAGE_JOBS.RESIZE, dto, {
      attempts: 2,
    });
    this.logger.log(`Queued image resize job ${job.id}`);
    return job.id as string;
  }

  async queueThumbnail(sourcePath: string): Promise<string> {
    const job = await this.imageQueue.add(
      IMAGE_JOBS.GENERATE_THUMBNAIL,
      { sourcePath, width: 150, height: 150 },
    );
    return job.id as string;
  }

  async queueOptimize(sourcePath: string): Promise<string> {
    const job = await this.imageQueue.add(IMAGE_JOBS.OPTIMIZE, {
      sourcePath,
      quality: 80,
    });
    return job.id as string;
  }

  async getJobStatus(jobId: string) {
    const job = await this.imageQueue.getJob(jobId);
    if (!job) return null;

    const state = await job.getState();
    const progress = job.progress;
    const result = job.returnvalue;
    const failReason = job.failedReason;

    return { jobId, state, progress, result, failReason };
  }
}
