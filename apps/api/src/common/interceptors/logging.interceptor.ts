import {
  CallHandler,
  ExecutionContext,
  Injectable,
  Logger,
  NestInterceptor,
  Optional,
} from '@nestjs/common';
import { Response } from 'express';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { RequestWithId } from '../middleware/request-id.middleware';
import { MetricsService } from '../services/metrics.service';

@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger('HTTP');

  constructor(@Optional() private readonly metrics?: MetricsService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const http = context.switchToHttp();
    const request = http.getRequest<RequestWithId>();
    const response = http.getResponse<Response>();
    const startedAt = Date.now();

    return next.handle().pipe(
      tap(() => {
        const durationMs = Date.now() - startedAt;
        const route = (request as RequestWithId & { route?: { path?: string } }).route?.path;
        this.metrics?.record(
          request.method,
          route ?? request.path,
          response.statusCode,
          durationMs,
        );
        this.logger.log(
          JSON.stringify({
            event: 'http_request',
            requestId: request.requestId ?? 'unknown',
            method: request.method,
            path: request.url,
            statusCode: response.statusCode,
            durationMs,
          }),
        );
      }),
    );
  }
}
