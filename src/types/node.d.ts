declare const __dirname: string;

declare class BufferClass {
  static from(data: string | number[] | ArrayBuffer, encoding?: string): Buffer;
  static concat(list: Buffer[]): Buffer;
  static byteLength(data: string): number;
  static alloc(size: number): Buffer;
  constructor(data: any);
  toString(encoding?: string): string;
  subarray(start?: number, end?: number): Buffer;
  [index: number]: number;
  length: number;
}

type Buffer = BufferClass;

declare const Buffer: typeof BufferClass;

interface NodeProcess {
  env: Record<string, string | undefined>;
  argv: string[];
  stdout: { write(data: string): void };
  stderr: { write(data: string): void };
  exit(code?: number): never;
  cwd(): string;
  on(event: string, listener: (...args: any[]) => void): void;
}

declare const process: NodeProcess;

declare module 'node:fs' {
  function readFileSync(path: string, options?: any): string;
  function existsSync(path: string): boolean;
  function writeFileSync(path: string, data: string): void;
  function mkdirSync(path: string, options?: any): void;
  export { readFileSync, existsSync, writeFileSync, mkdirSync };
}

declare module 'node:path' {
  function join(...segments: string[]): string;
  function dirname(path: string): string;
  export { join, dirname };
}

declare module '*.json' {
  const value: any;
  export default value;
}

declare const console: {
  log: (...args: any[]) => void;
  error: (...args: any[]) => void;
  warn: (...args: any[]) => void;
  info: (...args: any[]) => void;
};

declare function setImmediate(callback: (...args: any[]) => void, ...args: any[]): any;
declare function setTimeout(handler: (...args: any[]) => void, timeout?: number, ...args: any[]): any;
declare function clearTimeout(handle: any): void;
declare function setInterval(handler: (...args: any[]) => void, timeout?: number, ...args: any[]): any;
declare function clearInterval(handle: any): void;
type ArrayBuffer = any;
declare function require(path: string): any;
