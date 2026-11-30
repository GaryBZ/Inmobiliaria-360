import 'dotenv/config';
import 'reflect-metadata';
import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { HttpExceptionFilter } from './shared/http-exception.filter';
import { join } from 'node:path';
import { existsSync, mkdirSync } from 'node:fs';
import { ConfigService } from '@nestjs/config';
import { NestExpressApplication } from '@nestjs/platform-express';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  const config = app.get(ConfigService);
  if (config.get('NODE_ENV') === 'production' &&
    (!config.get<string>('JWT_SECRET') || config.get('JWT_SECRET') === 'solo-desarrollo-cambiar-por-secreto-aleatorio-de-32-caracteres')) {
    throw new Error('JWT_SECRET debe configurarse con un secreto seguro antes de producción');
  }
  const uploadPath = join(process.cwd(), config.get('UPLOAD_DIR', 'uploads'));
  if (!existsSync(uploadPath)) mkdirSync(uploadPath, { recursive: true });

  app.useGlobalPipes(new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
    transformOptions: { enableImplicitConversion: true },
  }));
  app.useGlobalFilters(new HttpExceptionFilter());
  app.setGlobalPrefix('api');
  app.enableCors({ origin: config.get('CORS_ORIGIN', 'http://localhost:4200') });
  app.useStaticAssets(uploadPath, { prefix: '/uploads/' });

  const swaggerConfig = new DocumentBuilder()
    .setTitle('InmoGestion360 API')
    .setDescription('API REST de gestión inmobiliaria. Autenticación: POST /auth/login y botón Authorize (Bearer JWT).')
    .setVersion('1.0')
    .addBearerAuth()
    .build();
  SwaggerModule.setup('api/docs', app, SwaggerModule.createDocument(app, swaggerConfig));
  await app.listen(config.get<number>('PORT', 3000));
}

void bootstrap();
