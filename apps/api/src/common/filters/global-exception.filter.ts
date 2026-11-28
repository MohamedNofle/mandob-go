import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { Response } from 'express';
import { AppException, ErrorCode } from '../errors/error-codes';
import { RequestWithId } from '../middleware/request-id.middleware';

interface ErrorBody {
  success: false;
  error: {
    code: string;
    message: string;
    requestId: string;
    details?: unknown;
  };
}

const STATUS_TO_ERROR_CODE: Record<number, ErrorCode> = {
  [HttpStatus.BAD_REQUEST]: ErrorCode.BAD_REQUEST,
  [HttpStatus.UNAUTHORIZED]: ErrorCode.UNAUTHORIZED,
  [HttpStatus.FORBIDDEN]: ErrorCode.FORBIDDEN,
  [HttpStatus.NOT_FOUND]: ErrorCode.NOT_FOUND,
  [HttpStatus.CONFLICT]: ErrorCode.CONFLICT,
  [HttpStatus.PAYLOAD_TOO_LARGE]: ErrorCode.PAYLOAD_TOO_LARGE,
  [HttpStatus.TOO_MANY_REQUESTS]: ErrorCode.RATE_LIMIT_EXCEEDED,
  [HttpStatus.SERVICE_UNAVAILABLE]: ErrorCode.SERVICE_UNAVAILABLE,
};

@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(GlobalExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<RequestWithId>();
    const requestId = request.requestId ?? 'unknown';

    const resolved = this.resolveException(exception);

    // Log full details internally; never expose stack traces to clients.
    this.logger.error(
      JSON.stringify({
        event: 'http_exception',
        requestId,
        method: request.method,
        path: request.url,
        statusCode: resolved.statusCode,
        code: resolved.code,
        message: resolved.message,
      }),
      exception instanceof Error ? exception.stack : undefined,
    );

    const body: ErrorBody = {
      success: false,
      error: {
        code: resolved.code,
        message: resolved.message,
        requestId,
        ...(resolved.details !== undefined ? { details: resolved.details } : {}),
      },
    };

    response.status(resolved.statusCode).json(body);
  }

  private resolveException(exception: unknown): {
    statusCode: number;
    code: string;
    message: string;
    details?: unknown;
  } {
    if (exception instanceof AppException) {
      return {
        statusCode: exception.getStatus(),
        code: exception.errorCode,
        message: exception.message,
        details: exception.details,
      };
    }

    if (exception instanceof HttpException) {
      const statusCode = exception.getStatus();
      const raw = exception.getResponse();

      if (typeof raw === 'object' && raw !== null) {
        const obj = raw as Record<string, unknown>;
        const isValidation = Array.isArray(obj.message);
        return {
          statusCode,
          code: isValidation
            ? ErrorCode.VALIDATION_ERROR
            : (STATUS_TO_ERROR_CODE[statusCode] ?? ErrorCode.INTERNAL_ERROR),
          message: isValidation
            ? 'Request validation failed'
            : String(obj.message ?? exception.message),
          ...(isValidation ? { details: obj.message } : {}),
        };
      }

      return {
        statusCode,
        code: STATUS_TO_ERROR_CODE[statusCode] ?? ErrorCode.INTERNAL_ERROR,
        message: typeof raw === 'string' ? raw : exception.message,
      };
    }

    if (exception instanceof Prisma.PrismaClientKnownRequestError) {
      if (exception.code === 'P2002') {
        return {
          statusCode: HttpStatus.CONFLICT,
          code: ErrorCode.CONFLICT,
          message: 'A record with the same unique value already exists',
        };
      }
      if (exception.code === 'P2025') {
        return {
          statusCode: HttpStatus.NOT_FOUND,
          code: ErrorCode.NOT_FOUND,
          message: 'Requested record was not found',
        };
      }
      return {
        statusCode: HttpStatus.BAD_REQUEST,
        code: ErrorCode.DATABASE_ERROR,
        message: 'Database operation could not be completed',
      };
    }

    return {
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      code: ErrorCode.INTERNAL_ERROR,
      message: 'An unexpected internal error occurred',
    };
  }
}
