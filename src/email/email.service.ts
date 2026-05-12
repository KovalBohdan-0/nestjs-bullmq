import { Injectable, Logger } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue, JobsOptions } from 'bullmq';
import { QUEUE_NAMES, EMAIL_JOBS } from '../constants/queue.constants';
import { SendEmailDto } from './dto/send-email.dto';

@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);

  constructor(
    @InjectQueue(QUEUE_NAMES.EMAIL) private readonly emailQueue: Queue,
  ) {}

  async sendWelcomeEmail(to: string, name: string): Promise<void> {
    const job = await this.emailQueue.add(
      EMAIL_JOBS.SEND_WELCOME,
      { to, name },
      {
        priority: 1,
        attempts: 3,
        backoff: { type: 'exponential', delay: 2000 },
      },
    );
    this.logger.log(`Queued welcome email job ${job.id} for ${to}`);
  }

  async sendPasswordReset(to: string, resetToken: string): Promise<void> {
    const job = await this.emailQueue.add(
      EMAIL_JOBS.SEND_PASSWORD_RESET,
      { to, resetToken },
      {
        priority: 1,
        delay: 0,
        attempts: 5,
        backoff: { type: 'exponential', delay: 1000 },
        removeOnComplete: { count: 50 },
      },
    );
    this.logger.log(`Queued password-reset email job ${job.id} for ${to}`);
  }

  async sendBulkNotifications(emails: SendEmailDto[]): Promise<void> {
    const jobs = emails.map((dto) => ({
      name: EMAIL_JOBS.SEND_NOTIFICATION,
      data: dto,
      opts: {
        attempts: 2,
        removeOnComplete: { count: 200 },
      } as JobsOptions,
    }));

    const added = await this.emailQueue.addBulk(jobs);
    this.logger.log(`Queued ${added.length} notification emails`);
  }

  async getQueueMetrics() {
    const [waiting, active, completed, failed, delayed] = await Promise.all([
      this.emailQueue.getWaitingCount(),
      this.emailQueue.getActiveCount(),
      this.emailQueue.getCompletedCount(),
      this.emailQueue.getFailedCount(),
      this.emailQueue.getDelayedCount(),
    ]);

    return { waiting, active, completed, failed, delayed };
  }

  async pauseQueue(): Promise<void> {
    await this.emailQueue.pause();
    this.logger.warn('Email queue paused');
  }

  async resumeQueue(): Promise<void> {
    await this.emailQueue.resume();
    this.logger.log('Email queue resumed');
  }

  async retryFailedJobs(): Promise<void> {
    const failedJobs = await this.emailQueue.getFailed();
    await Promise.all(failedJobs.map((job) => job.retry()));
    this.logger.log(`Retried ${failedJobs.length} failed email jobs`);
  }
}
