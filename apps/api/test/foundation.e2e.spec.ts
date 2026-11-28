import 'reflect-metadata';
import {
  Controller,
  Get,
  HttpStatus,
  INestApplication,
  Query,
  ValidationPipe,
} from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/bootstrap';
import { buildPaginationMeta, PaginationQueryDto } from '../src/common/dto/pagination.dto';
import { AppException, ErrorCode } from '../src/common/errors/error-codes';
import { PrismaService } from '../src/database/prisma.service';
import { Public } from '../src/modules/auth/decorators/public.decorator';

@Public()
@Controller('test-probe')
class TestProbeController {
  @Get('paginated')
  getPaginated(
    @Query(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
        expectedType: PaginationQueryDto,
      }),
    )
    query: PaginationQueryDto,
  ) {
    return {
      items: [{ id: 1 }],
      pagination: buildPaginationMeta(query.page, query.limit, 1),
    };
  }

  @Get('app-error')
  getAppError() {
    throw new AppException(
      ErrorCode.ORDER_VERSION_CONFLICT,
      'Order version conflict',
      HttpStatus.CONFLICT,
    );
  }

  @Get('unhandled-error')
  getUnhandledError() {
    throw new Error('Sensitive internal stack detail');
  }
}

describe('Mandob GO API Foundation (Phase 03)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    process.env.SKIP_DB_CONNECT = 'true';

    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
      controllers: [TestProbeController],
    })
      .overrideProvider(PrismaService)
      .useValue({
        isHealthy: async () => true,
        $connect: async () => undefined,
        $disconnect: async () => undefined,
      })
      .compile();

    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
  });

  afterAll(async () => {
    if (app) {
      await app.close();
    }
  });

  it('GET /api/v1/health returns standardized response and X-Request-Id', async () => {
    const res = await request(app.getHttpServer()).get('/api/v1/health').expect(200);

    expect(res.headers['x-request-id']).toBeTruthy();
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe('ok');
    expect(res.body.data.services.database).toBe('up');
    expect(res.body.meta.requestId).toBe(res.headers['x-request-id']);
  });

  it('preserves incoming X-Request-Id header', async () => {
    const customId = '11111111-2222-3333-4444-555555555555';
    const res = await request(app.getHttpServer())
      .get('/api/v1/health')
      .set('X-Request-Id', customId)
      .expect(200);

    expect(res.headers['x-request-id']).toBe(customId);
    expect(res.body.meta.requestId).toBe(customId);
  });

  it('returns standardized NOT_FOUND error for unknown routes without stack trace', async () => {
    const res = await request(app.getHttpServer()).get('/api/v1/does-not-exist').expect(404);

    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe(ErrorCode.NOT_FOUND);
    expect(res.body.error.requestId).toBeTruthy();
    expect(res.body.error.stack).toBeUndefined();
  });

  it('validates PaginationQueryDto and wraps paginated responses', async () => {
    const valid = await request(app.getHttpServer())
      .get('/api/v1/test-probe/paginated?page=1&limit=10')
      .expect(200);

    expect(valid.body.success).toBe(true);
    expect(valid.body.data).toEqual([{ id: 1 }]);
    expect(valid.body.meta.pagination).toEqual({
      page: 1,
      limit: 10,
      total: 1,
      totalPages: 1,
    });

    const invalid = await request(app.getHttpServer())
      .get('/api/v1/test-probe/paginated?page=0&unknownField=1')
      .expect(400);

    expect(invalid.body.success).toBe(false);
    expect(invalid.body.error.code).toBe(ErrorCode.VALIDATION_ERROR);
  });

  it('formats AppException and hides stack traces on unhandled errors', async () => {
    const appErr = await request(app.getHttpServer())
      .get('/api/v1/test-probe/app-error')
      .expect(409);

    expect(appErr.body).toMatchObject({
      success: false,
      error: {
        code: ErrorCode.ORDER_VERSION_CONFLICT,
        message: 'Order version conflict',
      },
    });

    const unhandled = await request(app.getHttpServer())
      .get('/api/v1/test-probe/unhandled-error')
      .expect(500);

    expect(unhandled.body.success).toBe(false);
    expect(unhandled.body.error.code).toBe(ErrorCode.INTERNAL_ERROR);
    expect(JSON.stringify(unhandled.body)).not.toContain('Sensitive internal stack detail');
  });
});
