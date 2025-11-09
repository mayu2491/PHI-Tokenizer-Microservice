import { TokenField } from '../tokenization/tokenizer';

export interface TokenRecord {
  field: TokenField;
  value: string;
  organizationId?: string;
}

export class TokenStore {
  private readonly storage = new Map<string, TokenRecord>();

  set(token: string, record: TokenRecord): void {
    this.storage.set(token, record);
  }

  get(token: string): TokenRecord | undefined {
    return this.storage.get(token);
  }
}

export const tokenStore = new TokenStore();
