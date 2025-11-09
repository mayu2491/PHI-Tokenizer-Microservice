"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.randomUUID = randomUUID;
const node_crypto_1 = require("node:crypto");
function randomUUID() {
    if (typeof node_crypto_1.randomUUID === 'function') {
        return (0, node_crypto_1.randomUUID)();
    }
    const bytes = (0, node_crypto_1.randomBytes)(16);
    bytes[6] = (bytes[6] & 0x0f) | 0x40;
    bytes[8] = (bytes[8] & 0x3f) | 0x80;
    const segments = [
        bytes.subarray(0, 4),
        bytes.subarray(4, 6),
        bytes.subarray(6, 8),
        bytes.subarray(8, 10),
        bytes.subarray(10, 16)
    ];
    return segments
        .map((segment) => Array.from(segment).map((n) => n.toString(16).padStart(2, '0')).join(''))
        .join('-');
}
