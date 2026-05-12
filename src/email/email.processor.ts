import { Processor, WorkerHost, OnWorkerEvent } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import { QUEUE_NAMES, EMAIL_JOBS } from '../constants/queue.constants';

interface WelcomeEmailData {
  to: string;
  name: string;
}

interface PasswordResetData {
  to: string;
  resetToken: string;
}

interface NotificationData {
  to: string;
  subject: string;
  body: string;
}

@Processor(QUEUE_NAMES.EMAIL, {
  concurrency: 5, 
})
export class EmailProcessor extends WorkerHost {
  private readonly logger = new Logger(EmailProcessor.name);

  async process(job: Job): Promise<{ sent: boolean; at: string }> {
    this.logger.debug(`Processing job ${job.id} [${job.name}]`);

    switch (job.name) {
      case EMAIL_JOBS.SEND_WELCOME:
        return this.handleWelcomeEmail(job as Job<WelcomeEmailData>);

      case EMAIL_JOBS.SEND_PASSWORD_RESET:
        return this.handlePasswordReset(job as Job<PasswordResetData>);

      case EMAIL_JOBS.SEND_NOTIFICATION:
        return this.handleNotification(job as Job<NotificationData>);

      default:
        throw new Error(`Unknown job name: ${job.name}`);
    }
  }

  private async handleWelcomeEmail(
    job: Job<WelcomeEmailData>,
  ): Promise<{ sent: boolean; at: string }> {
    const { to, name } = job.data;

    await job.updateProgress(10);

    const html = `<h1>Welcome, ${name}!</h1><p>Your account is ready.</p>`;
    await job.updateProgress(50);

    await this.simulateSend(to, 'Welcome to our platform!', html);
    await job.updateProgress(100);

    return { sent: true, at: new Date().toISOString() };
  }

  private async handlePasswordReset(
    job: Job<PasswordResetData>,
  ): Promise<{ sent: boolean; at: string }> {
    const { to, resetToken } = job.data;

    if (!resetToken) {
      throw new Error('resetToken is missing from job data');
    }

    await job.updateProgress(25);
    const link = `https://example.com/reset?token=${resetToken}`;
    const html = `<p>Reset your password: <a href="${link}">${link}</a></p>`;
    await job.updateProgress(75);

    await this.simulateSend(to, 'Password Reset Request', html);
    await job.updateProgress(100);

    return { sent: true, at: new Date().toISOString() };
  }

  private async handleNotification(
    job: Job<NotificationData>,
  ): Promise<{ sent: boolean; at: string }> {
    const { to, subject, body } = job.data;

    await job.updateProgress(50);
    await this.simulateSend(to, subject, body);
    await job.updateProgress(100);

    return { sent: true, at: new Date().toISOString() };
  }

  private async simulateSend(
    to: string,
    subject: string,
    _body: string,
  ): Promise<void> {
    await new Promise((r) => setTimeout(r, 100));
    this.logger.log(`Email sent → ${to} | Subject: "${subject}"`);
  }

  @OnWorkerEvent('active')
  onActive(job: Job): void {
    this.logger.log(`Job ${job.id} [${job.name}] started (attempt ${job.attemptsMade + 1})`);
  }

  @OnWorkerEvent('completed')
  onCompleted(job: Job, result: unknown): void {
    this.logger.log(`Job ${job.id} [${job.name}] completed → ${JSON.stringify(result)}`);
  }

  @OnWorkerEvent('failed')
  onFailed(job: Job | undefined, error: Error): void {
    this.logger.error(
      `Job ${job?.id} [${job?.name}] failed after ${job?.attemptsMade} attempts: ${error.message}`,
    );
  }

  @OnWorkerEvent('stalled')
  onStalled(jobId: string): void {
    this.logger.warn(`Job ${jobId} stalled — will be re-queued automatically`);
  }
}
