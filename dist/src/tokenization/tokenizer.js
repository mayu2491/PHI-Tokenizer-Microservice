"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.tokenize = tokenize;
const node_crypto_1 = require("node:crypto");
const env_1 = require("../config/env");
const FIELD_CONSTANTS = {
    mrn: 'phi:mrn',
    name: 'phi:name',
    dob: 'phi:dob'
};
function base64Url(buffer, targetLength) {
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
function deriveSalt(field, organizationId) {
    const org = organizationId ?? 'global';
    const source = `${FIELD_CONSTANTS[field]}:${org}`;
    return (0, node_crypto_1.createHash)('sha256').update(source).digest();
}
function deriveValue(field, value, pepper, organizationId) {
    const salt = deriveSalt(field, organizationId);
    const material = `${value}|${pepper}`;
    const derived = (0, node_crypto_1.pbkdf2Sync)(material, salt, env_1.config.pbkdf2Iterations, 32, 'sha256');
    const body = base64Url(derived, env_1.config.tokenLength);
    return `${env_1.config.version}_${body}`;
}
function tokenize(input) {
    const fullName = `${input.firstName.trim().toLowerCase()} ${input.lastName.trim().toLowerCase()}`.trim();
    const mrnToken = deriveValue('mrn', input.mrn, env_1.config.peppers.mrn, input.organizationId);
    const nameToken = deriveValue('name', fullName, env_1.config.peppers.name, input.organizationId);
    const dobToken = deriveValue('dob', input.dob, env_1.config.peppers.dob, input.organizationId);
    return { mrnToken, nameToken, dobToken };
}
