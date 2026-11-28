import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { RequestWithId } from '../middleware/request-id.middleware';

export interface ApiSuccessResponse<T> {
  success: true;
  data: T;
  meta: {
    requestId: string;
    [key: string]: unknown;
  };
}

export interface PaginatedPayload<T> {
  items: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

function isPaginatedPayload(value: unknown): value is PaginatedPayload<unknown> {
  return (
    typeof value === 'object' &&
    value !== null &&
    'items' in value &&
    'pagination' in value &&
    Array.isArray((value as PaginatedPayload<unknown>).items)
  );
}

@Injectable()
export class ResponseInterceptor<T> implements NestInterceptor<T, ApiSuccessResponse<T>> {
  intercept(context: ExecutionContext, next: CallHandler<T>): Observable<ApiSuccessResponse<T>> {
    const request = context.switchToHttp().getRequest<RequestWithId>();
    const requestId = request.requestId ?? 'unknown';

    return next.handle().pipe(
      map((payload) => {
        // Prometheus exposition must remain raw text, not the JSON envelope.
        if (request.path?.endsWith('/health/metrics')) {
          return payload as unknown as ApiSuccessResponse<T>;
        }

        if (isPaginatedPayload(payload)) {
          return {
            success: true,
            data: payload.items as unknown as T,
            meta: {
              requestId,
              pagination: payload.pagination,
            },
          };
        }

        return {
          success: true,
          data: payload,
          meta: {
            requestId,
          },
        };
      }),
    );
  }
}
