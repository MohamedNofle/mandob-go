import { Controller, Get, Inject, Optional, Res } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { SkipThrottle } from '@nestjs/throttler';
import { Response } from 'express';
import { PrismaService } from '../../database/prisma.service';
import { loadAppConfig } from '../../config/app.config';
import { MetricsService } from '../../common/services/metrics.service';
import { Public } from '../auth/decorators/public.decorator';

@ApiTags('Health')
@Public()
@SkipThrottle()
@Controller('health')
export class HealthController {
  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Optional()
    @Inject(MetricsService)
    private readonly metrics?: MetricsService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Check API and PostgreSQL health status' })
  @ApiResponse({ status: 200, description: 'Service health report' })
  async check() {
    const config = loadAppConfig();
    const dbHealthy = await this.prisma.isHealthy();

    return {
      status: dbHealthy ? 'ok' : 'degraded',
      version: config.appVersion,
      timestamp: new Date().toISOString(),
      services: {
        database: dbHealthy ? 'up' : 'down',
      },
    };
  }

  @Get('metrics')
  @ApiOperation({ summary: 'Prometheus metrics (text exposition)' })
  @ApiResponse({ status: 200, description: 'Prometheus metrics' })
  metricsEndpoint(@Res({ passthrough: true }) res: Response): string {
    res.header('Content-Type', 'text/plain; version=0.0.4; charset=utf-8');
    return this.metrics?.render() ?? '';
  }
}
