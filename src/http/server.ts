import { createServer, IncomingMessage, ServerResponse } from 'node:http';
import { config } from '../config/env';
import { getRequestBody, sendJson, setCorsHeaders } from '../utils/http';
import { applySecurityHeaders } from '../security/helmet';
import { tokenize, TokenizationInput } from '../tokenization/tokenizer';
import { tokenStore } from '../storage/tokenStore';
import { verifyScope } from '../security/auth';
import { RateLimiter } from '../security/rateLimiter';
import { errorLogger, requestLogger, responseLogger, withRequestContext, RequestContext } from '../utils/logger';

interface RouteHandler {
  (req: IncomingMessage, res: ServerResponse, context: RequestContext): Promise<void>;
}

class Router {
  private routes = new Map<string, RouteHandler>();

  register(method: string, path: string, handler: RouteHandler): void {
    this.routes.set(`${method.toUpperCase()} ${path}`, handler);
  }

  getHandler(method: string | undefined, path: string | undefined): RouteHandler | null {
    if (!method || !path) {
      return null;
    }
    return this.routes.get(`${method.toUpperCase()} ${path}`) ?? null;
  }
}

const router = new Router();
const rateLimiter = new RateLimiter(true);

router.register('POST', '/tokenize', async (req, res, context) => {
  if (!verifyScope(req, 'tokenize')) {
    sendJson(res, 401, { error: 'Unauthorized' });
    return;
  }
  let body: TokenizationInput & { organizationId?: string };
  try {
    body = await getRequestBody<TokenizationInput & { organizationId?: string }>(req);
  } catch (err) {
    sendJson(res, 400, { error: 'Invalid JSON payload' });
    return;
  }
  const requiredFields: Array<keyof TokenizationInput> = ['mrn', 'firstName', 'lastName', 'dob'];
  for (const field of requiredFields) {
    if (!body[field] || String(body[field]).trim().length === 0) {
      sendJson(res, 400, { error: `Missing field ${field}` });
      return;
    }
  }
  const result = tokenize(body);
  tokenStore.set(result.mrnToken, { field: 'mrn', value: body.mrn, organizationId: body.organizationId });
  tokenStore.set(result.nameToken, { field: 'name', value: `${body.firstName} ${body.lastName}`.trim(), organizationId: body.organizationId });
  tokenStore.set(result.dobToken, { field: 'dob', value: body.dob, organizationId: body.organizationId });
  responseLogger(context, { body: result });
  sendJson(res, 200, result);
});

router.register('POST', '/detokenize', async (req, res, context) => {
  if (!verifyScope(req, 'detokenize')) {
    sendJson(res, 403, { error: 'Forbidden' });
    return;
  }
  let body: { token?: string };
  try {
    body = await getRequestBody<{ token?: string }>(req);
  } catch (err) {
    sendJson(res, 400, { error: 'Invalid JSON payload' });
    return;
  }
  if (!body.token) {
    sendJson(res, 400, { error: 'Missing token' });
    return;
  }
  const record = tokenStore.get(body.token);
  if (!record) {
    sendJson(res, 404, { error: 'Token not found' });
    return;
  }
  const payload = { field: record.field, value: record.value, organizationId: record.organizationId };
  responseLogger(context, { body: payload });
  sendJson(res, 200, payload);
});

export function startServer(): void {
  const server = createServer(async (req, res) => {
    const context = withRequestContext();
    const origin = req.headers['origin'] || '*';
    setCorsHeaders(res, typeof origin === 'string' ? origin : '*');
    applySecurityHeaders(res);

    if (req.method === 'OPTIONS') {
      res.statusCode = 204;
      res.end();
      return;
    }

    const handler = router.getHandler(req.method, req.url);
    requestLogger(context, { method: req.method, url: req.url });

    if (!handler) {
      sendJson(res, 404, { error: 'Not Found' });
      return;
    }

    const allowed = await rateLimiter.guard(req, res);
    if (!allowed) {
      sendJson(res, 429, { error: 'Too Many Requests' });
      return;
    }

    try {
      await handler(req, res, context);
    } catch (error) {
      errorLogger(context, error as Error, { method: req.method, url: req.url });
      sendJson(res, 500, { error: 'Internal Server Error' });
    }
  });

  server.listen(config.port, config.host, () => {
    responseLogger({ requestId: 'startup' }, { message: `Server listening on ${config.host}:${config.port}` });
  });
}
