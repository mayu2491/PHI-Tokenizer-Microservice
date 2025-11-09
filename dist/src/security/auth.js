"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.verifyScope = verifyScope;
const env_1 = require("../config/env");
function getAuthorizationHeader(req) {
    const header = req.headers['authorization'] || req.headers['Authorization'];
    if (!header) {
        return null;
    }
    if (Array.isArray(header)) {
        return header[0] ?? null;
    }
    return header;
}
function verifyScope(req, requiredScope) {
    const authHeader = getAuthorizationHeader(req);
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return false;
    }
    const token = authHeader.substring(7);
    if (token !== env_1.config.apiKey.key) {
        return false;
    }
    if (requiredScope === 'tokenize') {
        return env_1.config.apiKey.scopes.includes('tokenize') || env_1.config.apiKey.scopes.includes('admin');
    }
    if (requiredScope === 'detokenize') {
        return env_1.config.apiKey.scopes.includes('admin');
    }
    if (requiredScope === 'admin') {
        return env_1.config.apiKey.scopes.includes('admin');
    }
    return false;
}
