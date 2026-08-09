import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // 仕様 §14: APIの基底は /v1。
  // /health はPHASE 0で定めたインフラ用のエンドポイントなのでルート直下に残す。
  app.setGlobalPrefix('v1', { exclude: ['health'] });

  // 仕様 §6。
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  // 仕様 §53 のエラー形式へ統一する。
  app.useGlobalFilters(new HttpExceptionFilter());

  app.enableCors({
    origin: process.env.WEB_ORIGIN ?? 'http://localhost:3000',
  });

  const port = process.env.API_PORT ?? 3001;
  await app.listen(port);
}
void bootstrap();
