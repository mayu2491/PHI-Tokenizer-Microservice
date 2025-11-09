"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.RateLimiter = void 0;
const redis_1 = require("../utils/redis");
const env_1 = require("../config/env");
const logger_1 = require("../utils/logger");
const inMemoryCounters = new Map();
function getClientIp(req) {
    const forwarded = req.headers['x-forwarded-for'];
    if (typeof forwarded === 'string' && forwarded.length > 0) {
        return forwarded.split(',')[0].trim();
    }
    const socket = req.socket || {};
    return socket.remoteAddress || 'unknown';
}
function inMemoryRateLimit(key, windowMs, max) {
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
class RateLimiter {
    constructor(enabled) {
        this.enabled = enabled;
        this.redisClient = null;
        if (this.enabled && env_1.config.rateLimit.redisEnabled) {
            this.redisClient = new redis_1.RedisClient(env_1.config.rateLimit.redisHost, env_1.config.rateLimit.redisPort);
        }
    }
    async guard(req, res) {
        if (!this.enabled) {
            return true;
        }
        const key = `rate:${getClientIp(req)}`;
        const ttl = env_1.config.rateLimit.windowMs;
        const max = env_1.config.rateLimit.maxRequests;
        try {
            if (this.redisClient) {
                const count = await this.redisClient.increment(key, ttl);
                const remaining = Math.max(0, max - count);
                res.setHeader('RateLimit-Limit', String(max));
                res.setHeader('RateLimit-Remaining', String(Math.max(0, remaining)));
                return count <= max;
            }
        }
        catch (err) {
            logger_1.logger.warn('Rate limiter redis fallback', { error: err.message });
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
exports.RateLimiter = RateLimiter;
