import { Controller, Post, Body, Get, Param, HttpCode, HttpStatus } from '@nestjs/common';
import { ImageService } from './image.service';
import { ResizeImageDto } from './dto/resize-image.dto';

@Controller('image')
export class ImageController {
  constructor(private readonly imageService: ImageService) {}

  @Post('resize')
  @HttpCode(HttpStatus.ACCEPTED)
  async resize(@Body() dto: ResizeImageDto) {
    const jobId = await this.imageService.queueResize(dto);
    return { jobId, message: 'Image resize job queued' };
  }

  @Post('thumbnail')
  @HttpCode(HttpStatus.ACCEPTED)
  async thumbnail(@Body() body: { sourcePath: string }) {
    const jobId = await this.imageService.queueThumbnail(body.sourcePath);
    return { jobId, message: 'Thumbnail generation job queued' };
  }

  @Get('status/:jobId')
  async status(@Param('jobId') jobId: string) {
    const status = await this.imageService.getJobStatus(jobId);
    if (!status) {
      return { message: 'Job not found' };
    }
    return status;
  }
}
