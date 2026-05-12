import {
  QueueEventsHost,
  QueueEventsListener,
  OnQueueEvent,
} from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { QUEUE_NAMES } from '../constants/queue.constants';

@QueueEventsListener(QUEUE_NAMES.EMAIL)
export class EmailQueueEventsListener extends QueueEventsHost {
  private readonly logger = new Logger('EmailQueueEvents');

  @OnQueueEvent('completed')
  onCompleted(event: { jobId: string; returnvalue: string }) {
    this.logger.log(`[COMPLETED] job ${event.jobId}`);
  }

  @OnQueueEvent('failed')
  onFailed(event: { jobId: string; failedReason: string }) {
    this.logger.error(
      `[FAILED] job ${event.jobId} — reason: ${event.failedReason}`,
    );
  }

  @OnQueueEvent('delayed')
  onDelayed(event: { jobId: string; delay: number }) {
    this.logger.debug(`[DELAYED] job ${event.jobId} delayed by ${event.delay}ms`);
  }

  @OnQueueEvent('stalled')
  onStalled(event: { jobId: string }) {
    this.logger.warn(`[STALLED] job ${event.jobId} — will be retried`);
  }
}
