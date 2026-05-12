import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { BullModule } from '@nestjs/bullmq';
import { ScheduleModule } from '@nestjs/schedule';
import { EmailModule } from './email/email.module';
import { ImageModule } from './image/image.module';
import { ReportModule } from './report/report.module';
import { HealthModule } from './health/health.module';
import queueConfig from './config/queue.config';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [queueConfig],
      envFilePath: ['.env'],
    }),

    BullModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: (configService: ConfigService) => ({
        connection: {
          host: configService.get<string>('queue.host'),
          port: configService.get<number>('queue.port'),
          password: configService.get<string>('queue.password'),
          ...(configService.get<boolean>('queue.tls') && { tls: {} }),
        },
        defaultJobOptions: {
          attempts: 3,
          backoff: {
            type: 'exponential',
            delay: 1000,
          },
          removeOnComplete: { count: 100 },
          removeOnFail: { count: 500 },
        },
      }),
      inject: [ConfigService],
    }),

    ScheduleModule.forRoot(),

    EmailModule,
    ImageModule,
    ReportModule,
    HealthModule,
  ],
})
export class AppModule {}
