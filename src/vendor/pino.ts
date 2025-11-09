interface RedactOptions {
  paths?: string[];
}

interface LoggerOptions {
  level?: 'trace' | 'debug' | 'info' | 'warn' | 'error' | 'fatal';
  base?: Record<string, unknown>;
  redact?: RedactOptions;
}

type LogLevel = 'trace' | 'debug' | 'info' | 'warn' | 'error' | 'fatal';

const LEVELS: LogLevel[] = ['trace', 'debug', 'info', 'warn', 'error', 'fatal'];

function redactValue(paths: string[] | undefined, data: Record<string, unknown>): Record<string, unknown> {
  if (!paths || paths.length === 0) {
    return data;
  }
  const clone = JSON.parse(JSON.stringify(data));
  for (const path of paths) {
    const segments = path.split('.');
    let target: any = clone;
    for (let i = 0; i < segments.length - 1; i += 1) {
      const key = segments[i];
      if (typeof target[key] !== 'object' || target[key] === null) {
        target = null;
        break;
      }
      target = target[key];
    }
    if (target && Object.prototype.hasOwnProperty.call(target, segments[segments.length - 1])) {
      target[segments[segments.length - 1]] = '[REDACTED]';
    }
  }
  return clone;
}

function isLevelEnabled(current: LogLevel, requested: LogLevel): boolean {
  return LEVELS.indexOf(requested) >= LEVELS.indexOf(current);
}

function serialize(entry: Record<string, unknown>): string {
  try {
    return JSON.stringify(entry);
  } catch (err) {
    return JSON.stringify({ msg: 'serialization failed', error: (err as Error).message });
  }
}

export interface Logger {
  level: LogLevel;
  child(bindings?: Record<string, unknown>): Logger;
  fatal(msg: string, data?: unknown): void;
  error(msg: string, data?: unknown): void;
  warn(msg: string, data?: unknown): void;
  info(msg: string, data?: unknown): void;
  debug(msg: string, data?: unknown): void;
  trace(msg: string, data?: unknown): void;
}

export default function pino(options: LoggerOptions = {}): Logger {
  const level: LogLevel = options.level ?? 'info';
  const baseBindings = options.base ?? {};
  const redactions = options.redact?.paths ?? [];

  const create = (bindings: Record<string, unknown> = {}): Logger => {
    const bindingState = { ...baseBindings, ...bindings };

    const log = (logLevel: LogLevel, msg: string, data?: unknown): void => {
      if (!isLevelEnabled(level, logLevel)) {
        return;
      }
      const entry: Record<string, unknown> = {
        ...bindingState,
        level: logLevel,
        time: new Date().toISOString(),
        msg
      };
      if (data && typeof data === 'object') {
        entry.data = redactValue(redactions, data as Record<string, unknown>);
      } else if (data !== undefined) {
        entry.data = data;
      }
      const serialized = serialize(entry);
      if (logLevel === 'error' || logLevel === 'fatal') {
        console.error(serialized);
      } else if (logLevel === 'warn') {
        console.warn(serialized);
      } else {
        console.log(serialized);
      }
    };

    return {
      level,
      child(childBindings?: Record<string, unknown>): Logger {
        return create(childBindings ?? {});
      },
      fatal(msg: string, data?: unknown) {
        log('fatal', msg, data);
      },
      error(msg: string, data?: unknown) {
        log('error', msg, data);
      },
      warn(msg: string, data?: unknown) {
        log('warn', msg, data);
      },
      info(msg: string, data?: unknown) {
        log('info', msg, data);
      },
      debug(msg: string, data?: unknown) {
        log('debug', msg, data);
      },
      trace(msg: string, data?: unknown) {
        log('trace', msg, data);
      }
    };
  };

  return create();
}
