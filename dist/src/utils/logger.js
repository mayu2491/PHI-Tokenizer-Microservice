"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.logger = void 0;
exports.withRequestContext = withRequestContext;
exports.requestLogger = requestLogger;
exports.responseLogger = responseLogger;
exports.errorLogger = errorLogger;
const pino_1 = __importDefault(require("../vendor/pino"));
const env_1 = require("../config/env");
const uuid_1 = require("../utils/uuid");
exports.logger = (0, pino_1.default)({
    level: env_1.config.logLevel,
    base: { service: 'phi-tokenizer-service', version: env_1.config.version },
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
function withRequestContext() {
    return { requestId: (0, uuid_1.randomUUID)() };
}
function requestLogger(context, details) {
    exports.logger.info('request', { requestId: context.requestId, req: details });
}
function responseLogger(context, details) {
    exports.logger.info('response', { requestId: context.requestId, res: details });
}
function errorLogger(context, err, details) {
    exports.logger.error('error', { requestId: context.requestId, error: err.message, stack: err.stack, details });
}
