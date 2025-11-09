#!/usr/bin/env node
import { tokenize } from '../src/tokenization/tokenizer';
import '../src/config/env';

interface Args {
  mrn?: string;
  firstName?: string;
  lastName?: string;
  dob?: string;
  organizationId?: string;
}

function parseArgs(argv: string[]): Args {
  const args: Args = {};
  for (let i = 2; i < argv.length; i += 1) {
    const current = argv[i];
    if (!current.startsWith('--')) {
      continue;
    }
    const key = current.slice(2);
    const value = argv[i + 1];
    if (value && !value.startsWith('--')) {
      (args as any)[key] = value;
      i += 1;
    } else {
      (args as any)[key] = 'true';
    }
  }
  return args;
}

function validateArgs(args: Args): asserts args is Required<Omit<Args, 'organizationId'>> & { organizationId?: string } {
  const required: Array<keyof Args> = ['mrn', 'firstName', 'lastName', 'dob'];
  for (const field of required) {
    if (!args[field]) {
      throw new Error(`Missing required argument --${field}`);
    }
  }
}

async function main(): Promise<void> {
  try {
    const args = parseArgs(process.argv);
    validateArgs(args);
    const result = tokenize(args as TokenInput);
    process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
  } catch (error) {
    process.stderr.write(`Error: ${(error as Error).message}\n`);
    process.exit(1);
  }
}

type TokenInput = {
  mrn: string;
  firstName: string;
  lastName: string;
  dob: string;
  organizationId?: string;
};

main();
