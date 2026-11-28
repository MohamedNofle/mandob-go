import { INestApplication, ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import helmet from 'helmet';
import { loadAppConfig } from './config/app.config';

export function configureApp(app: INestApplication): void {
  const config = loadAppConfig();

  const bigIntProto = BigInt.prototype as unknown as { toJSON?: () => string };
  if (typeof bigIntProto.toJSON !== 'function') {
    bigIntProto.toJSON = function (this: bigint): string {
      return this.toString();
    };
  }

  app.use(helmet());

  app.enableCors({
    origin: config.corsOrigins,
    credentials: true,
    methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Request-Id'],
  });

  app.setGlobalPrefix(config.apiPrefix);

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: {
        enableImplicitConversion: true,
      },
    }),
  );

  if (config.nodeEnv !== 'production') {
    const swaggerConfig = new DocumentBuilder()
      .setTitle('Mandob GO API')
      .setDescription('Distribution Operations Management System — REST API v1')
      .setVersion(config.appVersion)
      .addBearerAuth()
      .build();

    const document = SwaggerModule.createDocument(app, swaggerConfig);
    SwaggerModule.setup('api/docs', app, document);
  }
}
