import { pbkdf2Sync, createHash } from 'node:crypto';
import { config } from '../config/env';

export type TokenField = 'mrn' | 'name' | 'dob';

export interface TokenizationInput {
  mrn: string;
  firstName: string;
  lastName: string;
  dob: string;
  organizationId?: string;
}

export interface TokenizationResult {
  mrnToken: string;
  nameToken: string;
  dobToken: string;
}

const FIELD_CONSTANTS: Record<TokenField, string> = {
  mrn: 'phi:mrn',
  name: 'phi:name',
  dob: 'phi:dob'
};

function base64Url(buffer: Buffer, targetLength: number): string {
  const raw = buffer
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '');
  if (raw.length >= targetLength) {
    return raw.slice(0, targetLength);
  }
  if (raw.length < targetLength) {
    return raw.padEnd(targetLength, '0');
  }
  return raw;
}

function deriveSalt(field: TokenField, organizationId?: string): Buffer {
  const org = organizationId ?? 'global';
  const source = `${FIELD_CONSTANTS[field]}:${org}`;
  return createHash('sha256').update(source).digest();
}

function deriveValue(field: TokenField, value: string, pepper: string, organizationId?: string): string {
  const salt = deriveSalt(field, organizationId);
  const material = `${value}|${pepper}`;
  const derived = pbkdf2Sync(material, salt, config.pbkdf2Iterations, 32, 'sha256');
  const body = base64Url(derived, config.tokenLength);
  return `${config.version}_${body}`;
}

export function tokenize(input: TokenizationInput): TokenizationResult {
  const fullName = `${input.firstName.trim().toLowerCase()} ${input.lastName.trim().toLowerCase()}`.trim();
  const mrnToken = deriveValue('mrn', input.mrn, config.peppers.mrn, input.organizationId);
  const nameToken = deriveValue('name', fullName, config.peppers.name, input.organizationId);
  const dobToken = deriveValue('dob', input.dob, config.peppers.dob, input.organizationId);
  return { mrnToken, nameToken, dobToken };
}
