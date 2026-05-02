import { NestFactory, Reflector } from '@nestjs/core';
import { ValidationPipe, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { AppModule } from './app.module';
import * as cookieParser from 'cookie-parser';
import * as compression from 'compression';
import helmet from 'helmet';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    logger: ['error', 'warn', 'log'],
  });

  const config = app.get(ConfigService);
  const port = config.get<number>('port', 3005);
  const host = config.get<string>('host', '0.0.0.0');
  const appUrl = config.get<string>('appUrl', 'http://localhost:3005');

  app.use(
    helmet({
      crossOriginEmbedderPolicy: false,
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          imgSrc: ["'self'", 'data:', 'https:'],
          scriptSrc: ["'self'", "'unsafe-inline'", 'https://challenges.cloudflare.com'],
          styleSrc: ["'self'", "'unsafe-inline'"],
          frameSrc: ["'self'", 'https://challenges.cloudflare.com'],
          connectSrc: ["'self'", 'https://challenges.cloudflare.com'],
        },
      },
    }),
  );

  app.use(cookieParser(config.get('cookie.secret')));
  app.use(compression());

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
    }),
  );

  app.useGlobalFilters(new HttpExceptionFilter());

  app.enableCors({
    origin: [
      appUrl,
      'http://localhost:3000',
      'http://localhost:3005',
    ],
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-API-Key'],
  });

  app.setGlobalPrefix('api');

  if (config.get('nodeEnv') !== 'production') {
    const swaggerConfig = new DocumentBuilder()
      .setTitle(config.get('appName', 'URL Shortener'))
      .setDescription('Production URL Shortener API')
      .setVersion('1.0')
      .addBearerAuth()
      .addCookieAuth('access_token')
      .addApiKey({ type: 'apiKey', name: 'X-API-Key', in: 'header' }, 'api-key')
      .build();
    const document = SwaggerModule.createDocument(app, swaggerConfig);
    SwaggerModule.setup('api/docs', app, document);
  }

  const isProd = config.get('nodeEnv') === 'production';
  const jwtSecret = config.get<string>('jwt.secret');
  const cookieSecret = config.get<string>('cookie.secret');
  if (jwtSecret === 'change-this-secret-in-production' || cookieSecret === 'change-this-cookie-secret') {
    if (isProd) {
      throw new Error('CRITICAL: Default JWT_SECRET or COOKIE_SECRET detected in production. Set strong random values.');
    }
    Logger.warn('Using default secrets — set JWT_SECRET and COOKIE_SECRET in production', 'Security');
  }

  await app.listen(port, host);
  Logger.log(`Application running on http://${host}:${port}`, 'Bootstrap');
  Logger.log(`API docs: http://${host}:${port}/api/docs`, 'Bootstrap');
}

bootstrap();
