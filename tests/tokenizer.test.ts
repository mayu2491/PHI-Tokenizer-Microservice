import { test } from 'node:test';
import { strict as assert } from 'node:assert';

process.env.PEPPER_MRN = 'test-mrn';
process.env.PEPPER_NAME = 'test-name';
process.env.PEPPER_DOB = 'test-dob';
process.env.PBKDF2_ITERATIONS = '1000';
process.env.API_KEY = 'admin|tokenize:test-key';
process.env.TOKENIZER_VERSION = 'v1';

const { tokenize } = require('../src/tokenization/tokenizer');

const baseInput = {
  mrn: '123456',
  firstName: 'Alice',
  lastName: 'Smith',
  dob: '1990-01-01',
  organizationId: 'org-1'
};

test('deterministic tokenization produces consistent tokens', () => {
  const first = tokenize(baseInput);
  const second = tokenize(baseInput);
  assert.deepEqual(first, second);
});

test('tokens vary across different inputs to avoid collisions', () => {
  const first = tokenize(baseInput);
  const second = tokenize({ ...baseInput, mrn: '654321' });
  const third = tokenize({ ...baseInput, firstName: 'Bob' });
  assert.notEqual(first.mrnToken, second.mrnToken);
  assert.notEqual(first.nameToken, third.nameToken);
  assert.equal(first.dobToken, third.dobToken, 'DOB token should be same when DOB unchanged and peppers constant');
});
