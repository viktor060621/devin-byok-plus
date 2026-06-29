/**
 * modelFetcher.js unit test
 * Locks the model fetching logic behavior extracted from sidebarProvider
 */

import { test } from 'node:test';
import assert from 'node:assert';
import { createRequire } from 'node:module';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);
const mf = require(join(__dirname, '../../src/services/modelFetcher.js'));

test('normalizeModelsResponse', async (t) => {
  await t.test('data array shunted by provider', () => {
    const out = mf.normalizeModelsResponse({
      data: [{ id: 'claude-opus-4' }, { id: 'gpt-5' }],
    });
    assert.deepStrictEqual(out.providers.anthropic.models, [{ id: 'claude-opus-4', provider: 'anthropic' }]);
    assert.deepStrictEqual(out.providers.openai.models, [{ id: 'gpt-5', provider: 'openai' }]);
  });
  await t.test('return as is if already in providers structure', () => {
    const input = { providers: { anthropic: { models: [] } } };
    assert.strictEqual(mf.normalizeModelsResponse(input), input);
  });
  await t.test('throw error for unknown format', () => {
    assert.throws(() => mf.normalizeModelsResponse({ foo: 1 }), /Unknown model list format/);
  });
});

test('getModelListUrl', async (t) => {
  await t.test('throw error for empty value', () => {
    assert.throws(() => mf.getModelListUrl(''), /Please fill in the Base URL first/);
  });
  await t.test('convert messages path to /models', () => {
    assert.strictEqual(mf.getModelListUrl('https://api.x.com/v1/messages'), 'https://api.x.com/v1/models');
  });
  await t.test('keep unchanged if already /models', () => {
    assert.strictEqual(mf.getModelListUrl('https://api.x.com/v1/models'), 'https://api.x.com/v1/models');
  });
  await t.test('use http for local non-standard ports', () => {
    assert.strictEqual(mf.getModelListUrl('127.0.0.1:3006'), 'http://127.0.0.1:3006/v1/models');
  });
});

test('flattenModelIds / modelIdMatches', async (t) => {
  await t.test('flatten and deduplicate', () => {
    const ids = mf.flattenModelIds({
      providers: { anthropic: { models: [{ id: 'a' }] }, openai: { models: [{ id: 'b' }] } },
      data: [{ id: 'a' }],
    });
    assert.deepStrictEqual(ids.sort(), ['a', 'b']);
  });
  await t.test('empty target is considered a match', () => {
    assert.strictEqual(mf.modelIdMatches(['a'], ''), true);
  });
  await t.test('ignore -thinking suffix match', () => {
    assert.strictEqual(mf.modelIdMatches(['claude-opus-4'], 'claude-opus-4-thinking'), true);
    assert.strictEqual(mf.modelIdMatches(['x'], 'y'), false);
  });
});

test('isSslProtocolMismatch / toggleGatewayProtocol', async (t) => {
  await t.test('identify SSL protocol mismatch', () => {
    assert.strictEqual(mf.isSslProtocolMismatch(new Error('EPROTO ssl')), true);
    assert.strictEqual(mf.isSslProtocolMismatch(new Error('timeout')), false);
  });
  await t.test('https<->http toggle', () => {
    assert.strictEqual(mf.toggleGatewayProtocol('https://a.com/x'), 'http://a.com/x');
    assert.strictEqual(mf.toggleGatewayProtocol('http://a.com/x'), 'https://a.com/x');
  });
});

test('formatModelFetchError', async (t) => {
  await t.test('SSL error gives protocol hint', () => {
    assert.match(mf.formatModelFetchError(new Error('WRONG_VERSION_NUMBER')), /Protocol mismatch/);
  });
  await t.test('401 gives invalid key hint', () => {
    assert.match(mf.formatModelFetchError(new Error('HTTP 401')), /Invalid API Key/);
  });
});

test('normalizeProviderBaseUrl', async (t) => {
  await t.test('extract host and derive path', () => {
    const out = mf.normalizeProviderBaseUrl({ ANTHROPIC_API_HOST: 'https://api.x.com/custom' });
    assert.strictEqual(out.ANTHROPIC_API_HOST, 'api.x.com');
    assert.strictEqual(out.ANTHROPIC_API_PATH, '/custom/messages');
  });
});

test('fetchModelsFromGateway (inject proxyManager)', async (t) => {
  await t.test('throw error when no baseUrl and proxy is not running', async () => {
    const proxyManager = { getStatus: () => ({ running: false }) };
    await assert.rejects(
      mf.fetchModelsFromGateway('', '', proxyManager),
      /Please fill in the Base URL first/
    );
  });
});
