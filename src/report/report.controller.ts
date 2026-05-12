import { Controller, Post, Get, Delete, Body, Param, HttpCode, HttpStatus } from '@nestjs/common';
import { ReportService } from './report.service';

@Controller('report')
export class ReportController {
  constructor(private readonly reportService: ReportService) {}

  @Post('on-demand')
  @HttpCode(HttpStatus.ACCEPTED)
  async requestReport(@Body() body: { userId: string; type: string }) {
    const jobId = await this.reportService.queueOnDemandReport(
      body.userId,
      body.type,
    );
    return { jobId, message: 'Report generation queued' };
  }

  @Get('scheduled')
  async listScheduled() {
    const jobs = await this.reportService.listRepeatableJobs();
    return { jobs };
  }

  @Delete('scheduled/:key')
  @HttpCode(HttpStatus.NO_CONTENT)
  async removeScheduled(@Param('key') key: string) {
    await this.reportService.removeRepeatableJob(key);
  }
}
