"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const node_test_1 = require("node:test");
const node_assert_1 = require("node:assert");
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
(0, node_test_1.test)('deterministic tokenization produces consistent tokens', () => {
    const first = tokenize(baseInput);
    const second = tokenize(baseInput);
    node_assert_1.strict.deepEqual(first, second);
});
(0, node_test_1.test)('tokens vary across different inputs to avoid collisions', () => {
    const first = tokenize(baseInput);
    const second = tokenize({ ...baseInput, mrn: '654321' });
    const third = tokenize({ ...baseInput, firstName: 'Bob' });
    node_assert_1.strict.notEqual(first.mrnToken, second.mrnToken);
    node_assert_1.strict.notEqual(first.nameToken, third.nameToken);
    node_assert_1.strict.equal(first.dobToken, third.dobToken, 'DOB token should be same when DOB unchanged and peppers constant');
});
