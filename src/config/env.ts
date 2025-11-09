import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

export interface ApiKeyConfig {
  key: string;
  scopes: string[];
}

export interface RateLimitConfig {
  maxRequests: number;
  windowMs: number;
  redisHost: string;
  redisPort: number;
  redisEnabled: boolean;
}

export interface AppConfig {
  port: number;
  host: string;
  peppers: {
    mrn: string;
    name: string;
    dob: string;
  };
  pbkdf2Iterations: number;
  apiKey: ApiKeyConfig;
  tokenLength: number;
  rateLimit: RateLimitConfig;
  logLevel: 'trace' | 'debug' | 'info' | 'warn' | 'error' | 'fatal';
  version: string;
}

const ENV_FILE = join(process.cwd(), '.env');

function parseEnvFile(path: string): Record<string, string> {
  if (!existsSync(path)) {
    return {};
  }
  const content = readFileSync(path, 'utf8');
  const lines = content.split(/\r?\n/);
  const env: Record<string, string> = {};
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

function getEnv(key: string, fallback?: string): string {
  const value = process.env[key] ?? fileEnv[key] ?? fallback;
  if (value === undefined) {
    throw new Error(`Missing required environment variable ${key}`);
  }
  return value;
}

function parseApiKey(value: string): ApiKeyConfig {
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

export const config: AppConfig = {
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
  logLevel: getEnv('LOG_LEVEL', 'info') as AppConfig['logLevel'],
  version: getEnv('TOKENIZER_VERSION', 'v1')
};

export type Config = typeof config;
