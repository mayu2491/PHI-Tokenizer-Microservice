"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.startServer = startServer;
const node_http_1 = require("node:http");
const env_1 = require("../config/env");
const http_1 = require("../utils/http");
const helmet_1 = require("../security/helmet");
const tokenizer_1 = require("../tokenization/tokenizer");
const tokenStore_1 = require("../storage/tokenStore");
const auth_1 = require("../security/auth");
const rateLimiter_1 = require("../security/rateLimiter");
const logger_1 = require("../utils/logger");
class Router {
    constructor() {
        this.routes = new Map();
    }
    register(method, path, handler) {
        this.routes.set(`${method.toUpperCase()} ${path}`, handler);
    }
    getHandler(method, path) {
        if (!method || !path) {
            return null;
        }
        return this.routes.get(`${method.toUpperCase()} ${path}`) ?? null;
    }
}
const router = new Router();
const rateLimiter = new rateLimiter_1.RateLimiter(true);
router.register('POST', '/tokenize', async (req, res, context) => {
    if (!(0, auth_1.verifyScope)(req, 'tokenize')) {
        (0, http_1.sendJson)(res, 401, { error: 'Unauthorized' });
        return;
    }
    let body;
    try {
        body = await (0, http_1.getRequestBody)(req);
    }
    catch (err) {
        (0, http_1.sendJson)(res, 400, { error: 'Invalid JSON payload' });
        return;
    }
    const requiredFields = ['mrn', 'firstName', 'lastName', 'dob'];
    for (const field of requiredFields) {
        if (!body[field] || String(body[field]).trim().length === 0) {
            (0, http_1.sendJson)(res, 400, { error: `Missing field ${field}` });
            return;
        }
    }
    const result = (0, tokenizer_1.tokenize)(body);
    tokenStore_1.tokenStore.set(result.mrnToken, { field: 'mrn', value: body.mrn, organizationId: body.organizationId });
    tokenStore_1.tokenStore.set(result.nameToken, { field: 'name', value: `${body.firstName} ${body.lastName}`.trim(), organizationId: body.organizationId });
    tokenStore_1.tokenStore.set(result.dobToken, { field: 'dob', value: body.dob, organizationId: body.organizationId });
    (0, logger_1.responseLogger)(context, { body: result });
    (0, http_1.sendJson)(res, 200, result);
});
router.register('POST', '/detokenize', async (req, res, context) => {
    if (!(0, auth_1.verifyScope)(req, 'detokenize')) {
        (0, http_1.sendJson)(res, 403, { error: 'Forbidden' });
        return;
    }
    let body;
    try {
        body = await (0, http_1.getRequestBody)(req);
    }
    catch (err) {
        (0, http_1.sendJson)(res, 400, { error: 'Invalid JSON payload' });
        return;
    }
    if (!body.token) {
        (0, http_1.sendJson)(res, 400, { error: 'Missing token' });
        return;
    }
    const record = tokenStore_1.tokenStore.get(body.token);
    if (!record) {
        (0, http_1.sendJson)(res, 404, { error: 'Token not found' });
        return;
    }
    const payload = { field: record.field, value: record.value, organizationId: record.organizationId };
    (0, logger_1.responseLogger)(context, { body: payload });
    (0, http_1.sendJson)(res, 200, payload);
});
function startServer() {
    const server = (0, node_http_1.createServer)(async (req, res) => {
        const context = (0, logger_1.withRequestContext)();
        const origin = req.headers['origin'] || '*';
        (0, http_1.setCorsHeaders)(res, typeof origin === 'string' ? origin : '*');
        (0, helmet_1.applySecurityHeaders)(res);
        if (req.method === 'OPTIONS') {
            res.statusCode = 204;
            res.end();
            return;
        }
        const handler = router.getHandler(req.method, req.url);
        (0, logger_1.requestLogger)(context, { method: req.method, url: req.url });
        if (!handler) {
            (0, http_1.sendJson)(res, 404, { error: 'Not Found' });
            return;
        }
        const allowed = await rateLimiter.guard(req, res);
        if (!allowed) {
            (0, http_1.sendJson)(res, 429, { error: 'Too Many Requests' });
            return;
        }
        try {
            await handler(req, res, context);
        }
        catch (error) {
            (0, logger_1.errorLogger)(context, error, { method: req.method, url: req.url });
            (0, http_1.sendJson)(res, 500, { error: 'Internal Server Error' });
        }
    });
    server.listen(env_1.config.port, env_1.config.host, () => {
        (0, logger_1.responseLogger)({ requestId: 'startup' }, { message: `Server listening on ${env_1.config.host}:${env_1.config.port}` });
    });
}
