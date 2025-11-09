declare module 'node:http' {
  import { EventEmitter } from 'node:events';
  interface IncomingHttpHeaders {
    [header: string]: string | string[] | undefined;
  }
  class IncomingMessage extends EventEmitter {
    headers: IncomingHttpHeaders;
    method?: string;
    url?: string;
    socket: any;
    on(event: 'data', listener: (chunk: any) => void): this;
    on(event: 'end', listener: () => void): this;
    on(event: 'error', listener: (err: Error) => void): this;
  }
  class ServerResponse extends EventEmitter {
    statusCode: number;
    setHeader(name: string, value: string): void;
    end(data?: any): void;
  }
  type RequestListener = (req: IncomingMessage, res: ServerResponse) => void;
  function createServer(listener: RequestListener): {
    listen(port: number, host: string, callback?: () => void): void;
    close(): void;
  };
  export { IncomingMessage, ServerResponse, createServer };
}

declare module 'node:events' {
  class EventEmitter {
    on(event: string, listener: (...args: any[]) => void): this;
    emit(event: string, ...args: any[]): boolean;
  }
  export { EventEmitter };
}
