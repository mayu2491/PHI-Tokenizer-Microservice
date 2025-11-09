import { IncomingMessage, ServerResponse } from 'node:http';
import { RedisClient } from '../utils/redis';
import { config } from '../config/env';
import { logger } from '../utils/logger';

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
}

const inMemoryCounters = new Map<string, { count: number; expiresAt: number }>();

function getClientIp(req: IncomingMessage): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.length > 0) {
    return forwarded.split(',')[0].trim();
  }
  const socket: any = req.socket || {};
  return socket.remoteAddress || 'unknown';
}

function inMemoryRateLimit(key: string, windowMs: number, max: number): RateLimitResult {
  const now = Date.now();
  const existing = inMemoryCounters.get(key);
  if (!existing || existing.expiresAt <= now) {
    inMemoryCounters.set(key, { count: 1, expiresAt: now + windowMs });
    return { allowed: true, remaining: max - 1 };
  }
  existing.count += 1;
  if (existing.count > max) {
    return { allowed: false, remaining: 0 };
  }
  return { allowed: true, remaining: max - existing.count };
}

export class RateLimiter {
  private redisClient: RedisClient | null = null;

  constructor(private enabled: boolean) {
    if (this.enabled && config.rateLimit.redisEnabled) {
      this.redisClient = new RedisClient(config.rateLimit.redisHost, config.rateLimit.redisPort);
    }
  }

  async guard(req: IncomingMessage, res: ServerResponse): Promise<boolean> {
    if (!this.enabled) {
      return true;
    }
    const key = `rate:${getClientIp(req)}`;
    const ttl = config.rateLimit.windowMs;
    const max = config.rateLimit.maxRequests;
    try {
      if (this.redisClient) {
        const count = await this.redisClient.increment(key, ttl);
        const remaining = Math.max(0, max - count);
        res.setHeader('RateLimit-Limit', String(max));
        res.setHeader('RateLimit-Remaining', String(Math.max(0, remaining)));
        return count <= max;
      }
    } catch (err) {
      logger.warn('Rate limiter redis fallback', { error: (err as Error).message });
    }
    const result = inMemoryRateLimit(key, ttl, max);
    res.setHeader('RateLimit-Limit', String(max));
    res.setHeader('RateLimit-Remaining', String(Math.max(0, result.remaining)));
    if (!result.allowed) {
      res.setHeader('Retry-After', String(Math.ceil(ttl / 1000)));
    }
    return result.allowed;
  }
}
