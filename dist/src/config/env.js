"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.config = void 0;
const node_fs_1 = require("node:fs");
const node_path_1 = require("node:path");
const ENV_FILE = (0, node_path_1.join)(process.cwd(), '.env');
function parseEnvFile(path) {
    if (!(0, node_fs_1.existsSync)(path)) {
        return {};
    }
    const content = (0, node_fs_1.readFileSync)(path, 'utf8');
    const lines = content.split(/\r?\n/);
    const env = {};
    for (const rawLine of lines) {
        const line = rawLine.trim();
        if (!line || line.startsWith('#')) {
            continue;
        }
        const equalsIndex = line.indexOf('=');
        if (equalsIndex === -1) {
            continue;
        }
        const key = line.substring(0, equalsIndex).trim();
        let value = line.substring(equalsIndex + 1).trim();
        if (value.startsWith('"') && value.endsWith('"')) {
            value = value.slice(1, -1);
        }
        env[key] = value;
    }
    return env;
}
const fileEnv = parseEnvFile(ENV_FILE);
function getEnv(key, fallback) {
    const value = process.env[key] ?? fileEnv[key] ?? fallback;
    if (value === undefined) {
        throw new Error(`Missing required environment variable ${key}`);
    }
    return value;
}
function parseApiKey(value) {
    const [scopesPart, keyPart] = value.split(':');
    if (!keyPart) {
        throw new Error('API_KEY must be formatted as "scope1|scope2:keyValue"');
    }
    const scopes = scopesPart.split('|').map((scope) => scope.trim()).filter(Boolean);
    if (scopes.length === 0) {
        throw new Error('API_KEY must include at least one scope');
    }
    return { key: keyPart, scopes };
}
const DEFAULT_ITERATIONS = 150000;
const DEFAULT_PORT = 3000;
exports.config = {
    port: parseInt(getEnv('PORT', String(DEFAULT_PORT)), 10),
    host: getEnv('HOST', '0.0.0.0'),
    peppers: {
        mrn: getEnv('PEPPER_MRN'),
        name: getEnv('PEPPER_NAME'),
        dob: getEnv('PEPPER_DOB')
    },
    pbkdf2Iterations: parseInt(getEnv('PBKDF2_ITERATIONS', String(DEFAULT_ITERATIONS)), 10),
    apiKey: parseApiKey(getEnv('API_KEY')),
    tokenLength: parseInt(getEnv('TOKEN_LENGTH', '43'), 10),
    rateLimit: {
        maxRequests: parseInt(getEnv('RATE_LIMIT_MAX', '60'), 10),
        windowMs: parseInt(getEnv('RATE_LIMIT_WINDOW_MS', String(60_000)), 10),
        redisHost: getEnv('REDIS_HOST', 'redis'),
        redisPort: parseInt(getEnv('REDIS_PORT', '6379'), 10),
        redisEnabled: getEnv('RATE_LIMIT_REDIS_ENABLED', 'true') === 'true'
    },
    logLevel: getEnv('LOG_LEVEL', 'info'),
    version: getEnv('TOKENIZER_VERSION', 'v1')
};
