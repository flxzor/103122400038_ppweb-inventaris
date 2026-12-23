import type { IncomingMessage, ServerResponse } from 'node:http';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { configureApp } from './bootstrap.js';

type RequestHandler = (
  req: IncomingMessage,
  res: ServerResponse,
) => void | Promise<void>;

let handlerPromise: Promise<RequestHandler> | undefined;

/**
 * Handler serverless Vercel: inisialisasi Nest satu kali per instance,
 * lalu teruskan request ke Express yang dipakai Nest.
 */
function getHandler(): Promise<RequestHandler> {
  if (!handlerPromise) {
    handlerPromise = (async () => {
      const app = await NestFactory.create(AppModule);
      configureApp(app);
      await app.init();
      return app.getHttpAdapter().getInstance() as RequestHandler;
    })().catch((error: unknown) => {
      handlerPromise = undefined;
      throw error;
    });
  }
  return handlerPromise;
}

export default async function handler(
  req: IncomingMessage,
  res: ServerResponse,
): Promise<void> {
  const expressHandler = await getHandler();
  await expressHandler(req, res);
}
