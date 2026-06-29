/**
 * sidebar-utils.js unit tests
 * Lock the behavior of pure utility functions extracted from sidebarProvider
 */

import { test } from 'node:test';
import assert from 'node:assert';
import { createRequire } from 'node:module';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);
const utils = require(join(__dirname, '../../src/providers/sidebar-utils.js'));

test('redactSecret', async (t) => {
  await t.test('returns empty string for empty values', () => {
    assert.strictEqual(utils.redactSecret(''), '');
    assert.strictEqual(utils.redactSecret(null), '');
    assert.strictEqual(utils.redactSecret(undefined), '');
  });
  await t.test('short secret (<=8) keeps first 2 chars and labels length', () => {
    assert.strictEqual(utils.redactSecret('abc'), 'ab***(3)');
    assert.strictEqual(utils.redactSecret('12345678'), '12***(8)');
  });
  await t.test('long secret keeps first and last 4 chars and labels length', () => {
    assert.strictEqual(utils.redactSecret('sk-1234567890abcdef'), 'sk-1...cdef(19)');
  });
  await t.test('trims leading and trailing whitespace', () => {
    assert.strictEqual(utils.redactSecret('  abc  '), 'ab***(3)');
  });
});

test('shellQuote', async (t) => {
  await t.test('wraps normal string in single quotes', () => {
    assert.strictEqual(utils.shellQuote('hello'), "'hello'");
  });
  await t.test('escapes internal single quotes', () => {
    assert.strictEqual(utils.shellQuote("a'b"), "'a'\\''b'");
  });
});

test('isValidPortValue', async (t) => {
  await t.test('empty values are considered valid', () => {
    assert.strictEqual(utils.isValidPortValue(''), true);
    assert.strictEqual(utils.isValidPortValue(0), true);
  });
  await t.test('valid port range 1-65535', () => {
    assert.strictEqual(utils.isValidPortValue('3006'), true);
    assert.strictEqual(utils.isValidPortValue('1'), true);
    assert.strictEqual(utils.isValidPortValue('65535'), true);
  });
  await t.test('out of range ports are invalid', () => {
    assert.strictEqual(utils.isValidPortValue('65536'), false);
    assert.strictEqual(utils.isValidPortValue('-1'), false);
  });
});

test('isValidCompletionTimeoutValue', async (t) => {
  await t.test('empty values are considered valid', () => {
    assert.strictEqual(utils.isValidCompletionTimeoutValue(''), true);
  });
  await t.test('valid range 2000-60000', () => {
    assert.strictEqual(utils.isValidCompletionTimeoutValue('2000'), true);
    assert.strictEqual(utils.isValidCompletionTimeoutValue('12000'), true);
    assert.strictEqual(utils.isValidCompletionTimeoutValue('60000'), true);
  });
  await t.test('out of range is invalid', () => {
    assert.strictEqual(utils.isValidCompletionTimeoutValue('1999'), false);
    assert.strictEqual(utils.isValidCompletionTimeoutValue('60001'), false);
  });
});

test('envCheckItem', async (t) => {
  await t.test('constructs check item object', () => {
    assert.deepStrictEqual(
      utils.envCheckItem('id1', 'Name', 'ok', 'Details', true),
      { id: 'id1', name: 'Name', status: 'ok', detail: 'Details', fixable: true }
    );
  });
});

test('jsonBlock / textBlock', async (t) => {
  await t.test('jsonBlock generates json code block', () => {
    assert.strictEqual(utils.jsonBlock({ a: 1 }), '```json\n{\n  "a": 1\n}\n```');
  });
  await t.test('textBlock generates text code block', () => {
    assert.strictEqual(utils.textBlock('hi'), '```text\nhi\n```');
  });
  await t.test('textBlock empty value falls back to "None"', () => {
    assert.strictEqual(utils.textBlock(''), '```text\nNone\n```');
  });
});
