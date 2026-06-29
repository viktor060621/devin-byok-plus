/**
 * environmentProbe.js unit tests
 * Covers safely verifiable stateless I/O behavior (does not trigger real upstream network)
 */

import { test } from 'node:test';
import assert from 'node:assert';
import { createRequire } from 'node:module';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import net from 'node:net';

const __dirname = dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);
const ep = require(join(__dirname, '../../src/services/environmentProbe.js'));

test('execFileText', async (t) => {
  await t.test('Executing command returns stdout', async () => {
    const out = await ep.execFileText('node', ['-e', "process.stdout.write('hello')"], 5000);
    assert.strictEqual(out, 'hello');
  });
  await t.test('Reject when command fails', async () => {
    await assert.rejects(ep.execFileText('node', ['-e', 'process.exit(1)'], 5000));
  });
});

test('isPortFree', async (t) => {
  await t.test('Returns true for unused port', async () => {
    assert.strictEqual(await ep.isPortFree(0), true);
  });
  await t.test('Returns false for occupied port', async () => {
    const server = net.createServer();
    await new Promise((r) => server.listen(0, '127.0.0.1', r));
    const port = server.address().port;
    const free = await ep.isPortFree(port);
    server.close();
    assert.strictEqual(free, false);
  });
});

test('getPortListeners', async (t) => {
  await t.test('Returns empty array for empty port', async () => {
    assert.deepStrictEqual(await ep.getPortListeners(0), []);
  });
});

test('readWindsurfProductInfo (inject vscode)', async (t) => {
  await t.test('Fallback to env info when appRoot is missing', () => {
    const info = ep.readWindsurfProductInfo({
      env: { appRoot: '', appName: 'TestIDE' },
      version: '1.2.3',
    });
    assert.strictEqual(info.nameShort, 'TestIDE');
    assert.strictEqual(info.version, '1.2.3');
    assert.strictEqual(info.path, '');
  });
});

test('probeConfiguredModelStream pre-validation', async (t) => {
  await t.test('Default model not set', async () => {
    const r = await ep.probeConfiguredModelStream({ DEFAULT_MODEL: '' });
    assert.strictEqual(r.ok, false);
    assert.strictEqual(r.detail, 'Default model not set');
  });
  await t.test('API Key not configured', async () => {
    const r = await ep.probeConfiguredModelStream({ DEFAULT_MODEL: 'claude-opus-4-8' });
    assert.strictEqual(r.ok, false);
    assert.strictEqual(r.detail, 'API Key not configured');
  });
  await t.test('GPT models not covered yet', async () => {
    const r = await ep.probeConfiguredModelStream({
      DEFAULT_MODEL: 'gpt-5.4',
      ANTHROPIC_API_KEY: 'sk-x',
    });
    assert.strictEqual(r.ok, false);
    assert.match(r.detail, /Cover Claude\/Opus first/);
  });
});
