import 'reflect-metadata';
import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { configureApp } from './bootstrap';
import { loadAppConfig } from './config/app.config';

async function bootstrap(): Promise<void> {
  const config = loadAppConfig();
  const app = await NestFactory.create(AppModule, {
    bufferLogs: true,
  });

  configureApp(app);
  app.use(
    (
      req: { headers: { origin?: string } },
      res: { header: (k: string, v: string) => void },
      next: () => void,
    ) => {
      const origin = req.headers.origin;
      if (!origin || config.corsOrigins.includes(origin)) {
        res.header('Access-Control-Allow-Private-Network', 'true');
      }
      next();
    },
  );
  app.enableShutdownHooks();

  await app.listen(config.port);
  Logger.log(
    `Mandob GO API running on http://localhost:${config.port}/${config.apiPrefix}`,
    'Bootstrap',
  );
}

bootstrap();
