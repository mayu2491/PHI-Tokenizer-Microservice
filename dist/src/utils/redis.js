"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.RedisClient = void 0;
const node_net_1 = require("node:net");
const logger_1 = require("./logger");
class RedisClient {
    constructor(host, port) {
        this.host = host;
        this.port = port;
        this.socket = null;
        this.buffer = '';
        this.queue = [];
        this.errorQueue = [];
    }
    async connect() {
        if (this.socket) {
            return;
        }
        await new Promise((resolve, reject) => {
            const socket = new node_net_1.Socket();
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
    processBuffer() {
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
            }
            else if (resolver) {
                resolver(value);
            }
        }
    }
    parseResponse(response) {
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
            let value = '';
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
    async send(command, ...args) {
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
    async increment(key, ttlMs) {
        try {
            const value = await this.send('INCR', key);
            if (typeof value === 'number' && value === 1) {
                await this.send('PEXPIRE', key, ttlMs);
            }
            return Number(value);
        }
        catch (error) {
            logger_1.logger.error('redis increment error', { error: error.message });
            throw error;
        }
    }
}
exports.RedisClient = RedisClient;
