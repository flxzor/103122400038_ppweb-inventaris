import { Injectable, NestMiddleware } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';

const WINDOW_MS = 60_000;
const DEFAULT_LIMIT = 100;
const LOGIN_LIMIT = 10;
const AI_CHAT_LIMIT = 10;

interface Bucket {
  count: number;
  resetAt: number;
}

function getIp(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim() !== '') {
    return forwarded.split(',')[0].trim();
  }
  return req.ip ?? req.socket.remoteAddress ?? 'unknown';
}

function getLimit(method: string, path: string): number {
  if (method === 'POST' && path === '/api/auth/login') return LOGIN_LIMIT;
  if (method === 'POST' && path === '/api/ai/chat') return AI_CHAT_LIMIT;
  return DEFAULT_LIMIT;
}

/**
 * Pembatas request sederhana per IP per menit (pengganti @nestjs/throttler).
 * Batas: 100 request/menit, login dan chat AI 10 request/menit.
 */
@Injectable()
export class RateLimitMiddleware implements NestMiddleware {
  private readonly buckets = new Map<string, Bucket>();

  use(req: Request, res: Response, next: NextFunction): void {
    const now = Date.now();
    const path = req.originalUrl.split('?')[0];
    const key = `${getIp(req)}:${path === '/api/auth/login' || path === '/api/ai/chat' ? path : '*'}:${getLimit(req.method, path)}`;
    const limit = getLimit(req.method, path);

    let bucket = this.buckets.get(key);
    if (!bucket || now >= bucket.resetAt) {
      bucket = { count: 0, resetAt: now + WINDOW_MS };
      this.buckets.set(key, bucket);
    }
    bucket.count += 1;

    if (this.buckets.size > 10_000) {
      for (const [k, b] of this.buckets) {
        if (now >= b.resetAt) this.buckets.delete(k);
      }
    }

    if (bucket.count > limit) {
      const retryAfter = Math.ceil((bucket.resetAt - now) / 1000);
      res.setHeader('Retry-After', String(retryAfter));
      res.status(429).json({
        statusCode: 429,
        path: req.originalUrl,
        timestamp: new Date().toISOString(),
        message: 'Terlalu banyak permintaan, coba lagi sebentar lagi',
      });
      return;
    }

    next();
  }
}
