/**
 * promptTemplates.js unit tests
 * Lock the prompt template data extracted from sidebarProvider
 */

import { test } from 'node:test';
import assert from 'node:assert';
import { createRequire } from 'node:module';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);
const pt = require(join(__dirname, '../../src/services/promptTemplates.js'));

test('DEFAULT_SYSTEM_PROMPT', async (t) => {
  await t.test('Contains three core definition lines', () => {
    assert.match(pt.DEFAULT_SYSTEM_PROMPT, /You are Devin Local/);
    assert.match(pt.DEFAULT_SYSTEM_PROMPT, /Prioritize correctness/);
    assert.strictEqual(pt.DEFAULT_SYSTEM_PROMPT.split('\n').length, 3);
  });
});

test('BUILT_IN_PROMPT_TEMPLATES', async (t) => {
  await t.test('Total of 6 templates', () => {
    assert.strictEqual(pt.BUILT_IN_PROMPT_TEMPLATES.length, 6);
  });
  await t.test('Default template content equals DEFAULT_SYSTEM_PROMPT', () => {
    const def = pt.BUILT_IN_PROMPT_TEMPLATES.find((t) => t.id === 'default');
    assert.strictEqual(def.content, pt.DEFAULT_SYSTEM_PROMPT);
  });
  await t.test('Each template contains id/label/description/content', () => {
    for (const tpl of pt.BUILT_IN_PROMPT_TEMPLATES) {
      assert.ok(tpl.id && tpl.label && tpl.description && tpl.content, `Template ${tpl.id} fields are complete`);
    }
  });
  await t.test('id is unique', () => {
    const ids = pt.BUILT_IN_PROMPT_TEMPLATES.map((t) => t.id);
    assert.strictEqual(ids.length, new Set(ids).size);
  });
  await t.test('Non-default templates are all prefixed with the default prompt', () => {
    for (const tpl of pt.BUILT_IN_PROMPT_TEMPLATES.filter((t) => t.id !== 'default')) {
      assert.ok(tpl.content.startsWith(pt.DEFAULT_SYSTEM_PROMPT), `Template ${tpl.id} should start with the default prompt`);
    }
  });
});
