/**
 * diagnostics.js unit tests
 * Locks the diagnostic classifier and route resolution behavior extracted from sidebarProvider
 */

import { test } from 'node:test';
import assert from 'node:assert';
import { createRequire } from 'node:module';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);
const d = require(join(__dirname, '../../src/services/diagnostics.js'));

test('classifyProbeBody', async (t) => {
  await t.test('Empty response body', () => {
    assert.strictEqual(d.classifyProbeBody(''), 'No response body');
  });
  await t.test('Parse error in SSE data line', () => {
    const out = d.classifyProbeBody('data: {"error":{"type":"auth_error","message":"bad key"}}');
    assert.strictEqual(out, 'auth_error: bad key');
  });
  await t.test('Non-JSON falls back to compressed text', () => {
    assert.strictEqual(d.classifyProbeBody('plain   text'), 'plain text');
  });
});

test('classifyProbeHttpStatus', async (t) => {
  await t.test('401 Authentication failed', () => {
    assert.match(d.classifyProbeHttpStatus(401, ''), /HTTP 401 Authentication failed/);
  });
  await t.test('429 Rate limited', () => {
    assert.match(d.classifyProbeHttpStatus(429, ''), /HTTP 429 Quota\/Rate limited/);
  });
  await t.test('500+ Upstream error', () => {
    assert.match(d.classifyProbeHttpStatus(503, ''), /HTTP 503 Upstream service error/);
  });
});

test('classifyProbeSseError', async (t) => {
  await t.test('Non-error event returns undefined', () => {
    assert.strictEqual(d.classifyProbeSseError('data: {"text":"hi"}'), undefined);
  });
  await t.test('Authentication type SSE error', () => {
    const out = d.classifyProbeSseError('event: error\\ndata: {"error":{"message":"invalid api key"}}');
    assert.match(out, /Authentication failed/);
  });
});

test('classifyProbeNetworkError', async (t) => {
  await t.test('DNS failure', () => {
    assert.match(d.classifyProbeNetworkError({ code: 'ENOTFOUND', message: 'x' }), /DNS resolution failed/);
  });
  await t.test('Connection reset', () => {
    assert.match(d.classifyProbeNetworkError({ code: 'ECONNRESET', message: 'x' }), /Connection failed\/reset/);
  });
  await t.test('TLS certificate error', () => {
    assert.match(d.classifyProbeNetworkError({ message: 'self signed certificate' }), /TLS\/Certificate error/);
  });
});

test('Diagnostic model routing', async (t) => {
  await t.test('stripDiagnosticThinkingSuffix removes suffix', () => {
    assert.strictEqual(d.stripDiagnosticThinkingSuffix('claude-opus-4-8-thinking'), 'claude-opus-4-8');
  });
  await t.test('isDiagnosticOpenAIModel identifies gpt prefix', () => {
    assert.strictEqual(d.isDiagnosticOpenAIModel('gpt-5.4'), true);
    assert.strictEqual(d.isDiagnosticOpenAIModel('claude-opus-4-8'), false);
  });
  await t.test('resolveDiagnosticModelRoute __DEFAULT__ uses default model', () => {
    const r = d.resolveDiagnosticModelRoute('MODEL_CLAUDE_OPUS_4', { DEFAULT_MODEL: 'claude-opus-4-8' });
    assert.strictEqual(r.resolved, 'claude-opus-4-8');
    assert.strictEqual(r.provider, 'Anthropic');
    assert.strictEqual(r.usesDefault, true);
  });
  await t.test('resolveDiagnosticModelRoute maps to specific model and identifies OpenAI', () => {
    const r = d.resolveDiagnosticModelRoute('MODEL_GPT_4O', { DEFAULT_MODEL: '' });
    assert.strictEqual(r.resolved, 'gpt-4o');
    assert.strictEqual(r.provider, 'OpenAI');
  });
  await t.test('-priority marks fast tier', () => {
    const r = d.resolveDiagnosticModelRoute('gpt-5-4-xhigh-priority', { DEFAULT_MODEL: '' });
    assert.strictEqual(r.serviceTier, 'fast');
  });
});
,
test('checkModelRoutingDiagnostic', async (t) => {
  await t.test('status=ok when default model is set', () => {
    const item = d.checkModelRoutingDiagnostic({ DEFAULT_MODEL: 'claude-opus-4-8' });
    assert.strictEqual(item.id, 'model-routing');
    assert.strictEqual(item.status, 'ok');
    assert.match(item.detail, /DEFAULT_MODEL=claude-opus-4-8/);
  });
  await t.test('status=warning when no default model', () => {
    assert.strictEqual(d.checkModelRoutingDiagnostic({ DEFAULT_MODEL: '' }).status, 'warning');
  });
});

test('checkInlineFastTimeoutRisk', async (t) => {
  await t.test('thinking model risk detection', () => {
    const item = d.checkInlineFastTimeoutRisk({ DEFAULT_MODEL: 'claude-opus-4-8-thinking' });
    assert.strictEqual(item.status, 'warning');
    assert.match(item.detail, /thinking increases first-packet wait/);
  });
  await t.test('regular fast model has no significant risk', () => {
    const item = d.checkInlineFastTimeoutRisk({ DEFAULT_MODEL: 'claude-haiku', COMPLETION_TIMEOUT_MS: '12000' });
    assert.strictEqual(item.status, 'ok');
  });
});

test('sanitizeDiagnosticText / sanitizeEnvConfig', async (t) => {
  await t.test('sanitize api_key assignment', () => {
    assert.strictEqual(d.sanitizeDiagnosticText('api_key: sk-abcd1234efgh'), 'api_key: ***');
  });
  await t.test('sanitize sk- prefix token (without sensitive key prefix)', () => {
    assert.strictEqual(d.sanitizeDiagnosticText('used sk-abcd1234efgh5678'), 'used sk-abcd1234***');
  });
  await t.test('sanitize config object by key name', () => {
    const out = d.sanitizeEnvConfig({ ANTHROPIC_API_KEY: 'sk-1234567890ab', FOO: 'bar' });
    assert.match(out.ANTHROPIC_API_KEY, /\.\.\./);
    assert.strictEqual(out.FOO, 'bar');
  });
});

test('readJsonObject', async (t) => {
  await t.test('returns undefined when file does not exist', () => {
    assert.strictEqual(d.readJsonObject('/nonexistent/x.json'), undefined);
  });
});
