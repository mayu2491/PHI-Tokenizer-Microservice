import { IncomingMessage } from 'node:http';
import { config } from '../config/env';

export type Scope = 'tokenize' | 'admin' | 'detokenize';

function getAuthorizationHeader(req: IncomingMessage): string | null {
  const header = req.headers['authorization'] || req.headers['Authorization'];
  if (!header) {
    return null;
  }
  if (Array.isArray(header)) {
    return header[0] ?? null;
  }
  return header;
}

export function verifyScope(req: IncomingMessage, requiredScope: Scope): boolean {
  const authHeader = getAuthorizationHeader(req);
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return false;
  }
  const token = authHeader.substring(7);
  if (token !== config.apiKey.key) {
    return false;
  }
  if (requiredScope === 'tokenize') {
    return config.apiKey.scopes.includes('tokenize') || config.apiKey.scopes.includes('admin');
  }
  if (requiredScope === 'detokenize') {
    return config.apiKey.scopes.includes('admin');
  }
  if (requiredScope === 'admin') {
    return config.apiKey.scopes.includes('admin');
  }
  return false;
}
