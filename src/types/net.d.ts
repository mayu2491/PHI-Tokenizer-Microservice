declare module 'node:net' {
  import { EventEmitter } from 'node:events';
  class Socket extends EventEmitter {
    connect(port: number, host: string, listener?: () => void): void;
    write(data: string, callback?: (err?: Error) => void): void;
    end(): void;
    destroy(): void;
    setEncoding(encoding: string): void;
  }
  export { Socket };
}
