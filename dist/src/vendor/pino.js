"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = pino;
const LEVELS = ['trace', 'debug', 'info', 'warn', 'error', 'fatal'];
function redactValue(paths, data) {
    if (!paths || paths.length === 0) {
        return data;
    }
    const clone = JSON.parse(JSON.stringify(data));
    for (const path of paths) {
        const segments = path.split('.');
        let target = clone;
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
function isLevelEnabled(current, requested) {
    return LEVELS.indexOf(requested) >= LEVELS.indexOf(current);
}
function serialize(entry) {
    try {
        return JSON.stringify(entry);
    }
    catch (err) {
        return JSON.stringify({ msg: 'serialization failed', error: err.message });
    }
}
function pino(options = {}) {
    const level = options.level ?? 'info';
    const baseBindings = options.base ?? {};
    const redactions = options.redact?.paths ?? [];
    const create = (bindings = {}) => {
        const bindingState = { ...baseBindings, ...bindings };
        const log = (logLevel, msg, data) => {
            if (!isLevelEnabled(level, logLevel)) {
                return;
            }
            const entry = {
                ...bindingState,
                level: logLevel,
                time: new Date().toISOString(),
                msg
            };
            if (data && typeof data === 'object') {
                entry.data = redactValue(redactions, data);
            }
            else if (data !== undefined) {
                entry.data = data;
            }
            const serialized = serialize(entry);
            if (logLevel === 'error' || logLevel === 'fatal') {
                console.error(serialized);
            }
            else if (logLevel === 'warn') {
                console.warn(serialized);
            }
            else {
                console.log(serialized);
            }
        };
        return {
            level,
            child(childBindings) {
                return create(childBindings ?? {});
            },
            fatal(msg, data) {
                log('fatal', msg, data);
            },
            error(msg, data) {
                log('error', msg, data);
            },
            warn(msg, data) {
                log('warn', msg, data);
            },
            info(msg, data) {
                log('info', msg, data);
            },
            debug(msg, data) {
                log('debug', msg, data);
            },
            trace(msg, data) {
                log('trace', msg, data);
            }
        };
    };
    return create();
}
