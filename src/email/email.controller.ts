import { Controller, Post, Body, Get, HttpCode, HttpStatus } from '@nestjs/common';
import { EmailService } from './email.service';
import { SendEmailDto } from './dto/send-email.dto';

@Controller('email')
export class EmailController {
  constructor(private readonly emailService: EmailService) {}

  @Post('welcome')
  @HttpCode(HttpStatus.ACCEPTED)
  async sendWelcome(@Body() body: { to: string; name: string }) {
    await this.emailService.sendWelcomeEmail(body.to, body.name);
    return { message: 'Welcome email queued' };
  }

  @Post('password-reset')
  @HttpCode(HttpStatus.ACCEPTED)
  async sendPasswordReset(@Body() body: { to: string; resetToken: string }) {
    await this.emailService.sendPasswordReset(body.to, body.resetToken);
    return { message: 'Password reset email queued' };
  }

  @Post('bulk')
  @HttpCode(HttpStatus.ACCEPTED)
  async sendBulk(@Body() emails: SendEmailDto[]) {
    await this.emailService.sendBulkNotifications(emails);
    return { message: `${emails.length} emails queued` };
  }

  @Get('metrics')
  async getMetrics() {
    return this.emailService.getQueueMetrics();
  }

  @Post('pause')
  @HttpCode(HttpStatus.NO_CONTENT)
  async pause() {
    await this.emailService.pauseQueue();
  }

  @Post('resume')
  @HttpCode(HttpStatus.NO_CONTENT)
  async resume() {
    await this.emailService.resumeQueue();
  }

  @Post('retry-failed')
  @HttpCode(HttpStatus.ACCEPTED)
  async retryFailed() {
    await this.emailService.retryFailedJobs();
    return { message: 'Failed jobs re-queued' };
  }
}
