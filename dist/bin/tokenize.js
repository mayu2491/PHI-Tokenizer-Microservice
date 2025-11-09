#!/usr/bin/env node
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const tokenizer_1 = require("../src/tokenization/tokenizer");
require("../src/config/env");
function parseArgs(argv) {
    const args = {};
    for (let i = 2; i < argv.length; i += 1) {
        const current = argv[i];
        if (!current.startsWith('--')) {
            continue;
        }
        const key = current.slice(2);
        const value = argv[i + 1];
        if (value && !value.startsWith('--')) {
            args[key] = value;
            i += 1;
        }
        else {
            args[key] = 'true';
        }
    }
    return args;
}
function validateArgs(args) {
    const required = ['mrn', 'firstName', 'lastName', 'dob'];
    for (const field of required) {
        if (!args[field]) {
            throw new Error(`Missing required argument --${field}`);
        }
    }
}
async function main() {
    try {
        const args = parseArgs(process.argv);
        validateArgs(args);
        const result = (0, tokenizer_1.tokenize)(args);
        process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
    }
    catch (error) {
        process.stderr.write(`Error: ${error.message}\n`);
        process.exit(1);
    }
}
main();
