import pino from '../vendor/pino';
import { config } from '../config/env';
import { randomUUID } from '../utils/uuid';

export type RequestContext = {
  requestId: string;
};

export const logger = pino({
  level: config.logLevel,
  base: { service: 'phi-tokenizer-service', version: config.version },
  redact: {
    paths: [
      'req.body.mrn',
      'req.body.firstName',
      'req.body.lastName',
      'req.body.dob',
      'res.body.original',
      'res.body.mrn',
      'res.body.firstName',
      'res.body.lastName',
      'res.body.dob'
    ]
  }
});

export function withRequestContext(): RequestContext {
  return { requestId: randomUUID() };
}

export function requestLogger(context: RequestContext, details: Record<string, unknown>): void {
  logger.info('request', { requestId: context.requestId, req: details });
}

export function responseLogger(context: RequestContext, details: Record<string, unknown>): void {
  logger.info('response', { requestId: context.requestId, res: details });
}

export function errorLogger(context: RequestContext, err: Error, details?: Record<string, unknown>): void {
  logger.error('error', { requestId: context.requestId, error: err.message, stack: err.stack, details });
}
