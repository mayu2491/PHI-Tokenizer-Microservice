import { Socket } from 'node:net';
import { logger } from './logger';

export class RedisClient {
  private socket: Socket | null = null;
  private buffer = '';
  private queue: Array<(value: string | number) => void> = [];
  private errorQueue: Array<(err: Error) => void> = [];

  constructor(private host: string, private port: number) {}

  async connect(): Promise<void> {
    if (this.socket) {
      return;
    }
    await new Promise<void>((resolve, reject) => {
      const socket = new Socket();
      socket.connect(this.port, this.host, () => {
        this.socket = socket;
        resolve();
      });
      socket.on('error', (err) => {
        reject(err);
      });
      socket.on('data', (chunk) => {
        this.buffer += chunk.toString();
        this.processBuffer();
      });
      socket.on('close', () => {
        this.socket = null;
        this.queue = [];
        this.errorQueue = [];
      });
    });
  }

  private processBuffer(): void {
    while (true) {
      const result = this.parseResponse(this.buffer);
      if (!result) {
        return;
      }
      const { value, rest } = result;
      this.buffer = rest;
      const resolver = this.queue.shift();
      const rejecter = this.errorQueue.shift();
      if (typeof value === 'string' && value.startsWith('ERR')) {
        if (rejecter) {
          rejecter(new Error(value));
        }
      } else if (resolver) {
        resolver(value);
      }
    }
  }

  private parseResponse(response: string): { value: string | number; rest: string } | null {
    if (!response) {
      return null;
    }
    const prefix = response[0];
    if (prefix === '+') {
      const end = response.indexOf('\r\n');
      if (end === -1) {
        return null;
      }
      return { value: response.substring(1, end), rest: response.substring(end + 2) };
    }
    if (prefix === ':') {
      const end = response.indexOf('\r\n');
      if (end === -1) {
        return null;
      }
      const num = Number(response.substring(1, end));
      return { value: num, rest: response.substring(end + 2) };
    }
    if (prefix === '-') {
      const end = response.indexOf('\r\n');
      if (end === -1) {
        return null;
      }
      return { value: response.substring(1, end), rest: response.substring(end + 2) };
    }
    if (prefix === '$') {
      const end = response.indexOf('\r\n');
      if (end === -1) {
        return null;
      }
      const length = Number(response.substring(1, end));
      if (length === -1) {
        return { value: '', rest: response.substring(end + 2) };
      }
      const start = end + 2;
      const finish = start + length;
      if (response.length < finish + 2) {
        return null;
      }
      const value = response.substring(start, finish);
      return { value, rest: response.substring(finish + 2) };
    }
    if (prefix === '*') {
      const end = response.indexOf('\r\n');
      if (end === -1) {
        return null;
      }
      const count = Number(response.substring(1, end));
      let rest = response.substring(end + 2);
      let value: string | number = '';
      for (let i = 0; i < count; i += 1) {
        const nested = this.parseResponse(rest);
        if (!nested) {
          return null;
        }
        value = nested.value;
        rest = nested.rest;
      }
      return { value, rest };
    }
    return null;
  }

  async send(command: string, ...args: Array<string | number>): Promise<string | number> {
    if (!this.socket) {
      await this.connect();
    }
    return new Promise((resolve, reject) => {
      if (!this.socket) {
        reject(new Error('Redis socket not connected'));
        return;
      }
      this.queue.push(resolve);
      this.errorQueue.push(reject);
      const parts = [command, ...args.map((arg) => String(arg))];
      const serialized = `*${parts.length}\r\n${parts
        .map((part) => `$${Buffer.byteLength(part)}\r\n${part}\r\n`)
        .join('')}`;
      this.socket.write(serialized, (err) => {
        if (err) {
          this.queue.pop();
          this.errorQueue.pop();
          reject(err);
        }
      });
    });
  }

  async increment(key: string, ttlMs: number): Promise<number> {
    try {
      const value = await this.send('INCR', key);
      if (typeof value === 'number' && value === 1) {
        await this.send('PEXPIRE', key, ttlMs);
      }
      return Number(value);
    } catch (error) {
      logger.error('redis increment error', { error: (error as Error).message });
      throw error;
    }
  }
}
