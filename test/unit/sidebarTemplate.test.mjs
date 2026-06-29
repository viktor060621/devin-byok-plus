/**
 * sidebarTemplate.js unit test
 * Tests HTML template rendering functionality
 */

import { test } from 'node:test';
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const projectRoot = join(__dirname, '../..');

// Dynamically import sidebarTemplate
let renderSidebarHtml;

test('sidebarTemplate.js module loading', async (t) => {
  await t.test('should be able to load the module', async () => {
    const module = await import(join(projectRoot, 'src/views/sidebarTemplate.js'));
    renderSidebarHtml = module.renderSidebarHtml;
    assert.ok(renderSidebarHtml, 'Module should export renderSidebarHtml function');
    assert.strictEqual(typeof renderSidebarHtml, 'function', 'renderSidebarHtml should be a function');
  });
});

test('HTML structure rendering', async (t) => {
  const mockContext = {
    nonce: 'test-nonce-123',
    cspSource: 'vscode-resource:',
    scriptUri: 'script.js',
    cssUri: 'style.css',
    tmp02: { hybridPort: 3006, inferencePort: 3001, running: false, uptime: 0, requestCount: 0 },
    tmp2: {},
    tmp8: '',
    tmp9: false,
    tmp10: 'test-nonce',
    tmp11: 'vscode-resource:',
    tmp12: 'script.js',
    tmp12a: 'tailwind.css',
    tmp17: '#888',
    tmp21: '#444',
    tmp25: '', tmp26: '', tmp27: '', tmp28: '', tmp29: '', tmp30: '', tmp31: '', tmp32: '',
    tmp3: '', tmp4: '', tmp5: false, tmp6: '', tmp34: 'badge-warning', tmp35: 'Not Installed', tmp36: 'Waiting for logs...'
  };

  await t.test('should return a valid HTML string', () => {
    const html = renderSidebarHtml(mockContext);
    assert.ok(html, 'Should return HTML');
    assert.ok(html.includes('<!DOCTYPE html>'), 'Should contain DOCTYPE');
    assert.ok(html.includes('<html'), 'Should contain html tag');
  });

  await t.test('should contain necessary meta tags', () => {
    const html = renderSidebarHtml(mockContext);
    assert.ok(html.includes('<meta charset="UTF-8">'), 'Should contain charset meta');
    assert.ok(html.includes('Content-Security-Policy'), 'Should contain CSP meta');
  });

  await t.test('should contain three Tab buttons', () => {
    const html = renderSidebarHtml(mockContext);
    assert.ok(html.includes('data-tab="tab-system"'), 'Should contain system patch tab');
    assert.ok(html.includes('data-tab="tab-config"'), 'Should contain config connection tab');
    assert.ok(html.includes('data-tab="tab-control"'), 'Should contain control status tab');
  });

  await t.test('should contain usage tutorial', () => {
    const html = renderSidebarHtml(mockContext);
    assert.ok(html.includes('📖 Usage Tutorial'), 'Should contain usage tutorial title');
    assert.ok(html.includes('tutorialBody'), 'Should contain tutorial body area');
  });

  await t.test('should contain save configuration button', () => {
    const html = renderSidebarHtml(mockContext);
    assert.ok(html.includes('💾 Save Config'), 'Should contain save button');
    assert.ok(html.includes('data-ws-action="saveConfig"'), 'Should have saveConfig action');
  });

  await t.test('should contain log control buttons', () => {
    const html = renderSidebarHtml(mockContext);
    assert.ok(html.includes('data-ws-action="clearLogs"'), 'Should have clear logs button');
    assert.ok(html.includes('data-ws-action="toggleLogPause"'), 'Should have pause logs button');
    assert.ok(html.includes('data-ws-action="copyLogs"'), 'Should have copy logs button');
  });

  await t.test('should contain advanced route configuration', () => {
    const html = renderSidebarHtml(mockContext);
    assert.ok(html.includes('Advanced Route Configuration'), 'Should contain advanced route title');
    assert.ok(html.includes('cfgAnthropicPath'), 'Should contain Anthropic path config');
    assert.ok(html.includes('cfgOpenaiPath'), 'Should contain OpenAI path config');
  });
});

test('XSS protection', async (t) => {
  const maliciousContext = {
    nonce: '<script>alert("xss")</script>',
    cspSource: 'vscode-resource:',
    scriptUri: 'script.js',
    cssUri: 'style.css',
    tmp02: { hybridPort: 3006, inferencePort: 3001, running: false, uptime: 0, requestCount: 0 },
    tmp2: { ANTHROPIC_API_PATH: '<script>alert("xss")</script>' },
    tmp8: '<img src=x onerror=alert("xss")>',
    tmp9: false,
    tmp10: 'test-nonce',
    tmp11: 'vscode-resource:',
    tmp12: 'script.js',
    tmp12a: 'tailwind.css',
    tmp17: '#888',
    tmp21: '#444',
    tmp25: '<script>evil()</script>',
    tmp26: '"><script>alert("xss")</script>',
    tmp27: '', tmp28: '', tmp29: '', tmp30: '', tmp31: '', tmp32: '',
    tmp3: '', tmp4: '', tmp5: false, tmp6: '', tmp34: 'badge-warning', tmp35: 'Not Installed', tmp36: 'Waiting for logs...'
  };

  await t.test('should escape user input', () => {
    const html = renderSidebarHtml(maliciousContext);
    // Verify dangerous tags do not appear in executable form (angle brackets must be escaped)
    assert.ok(!html.includes('<script>alert'), 'Should not contain unescaped script tag');
    assert.ok(!html.includes('<img src=x onerror'), 'Should not contain unescaped img tag');
    // Reverse confirmation: malicious content should exist as escaped entities
    assert.ok(html.includes('&lt;script&gt;') || html.includes('&lt;img'), 'Dangerous input should be escaped to HTML entities');
  });
});

test('Boundary case handling', async (t) => {
  await t.test('should handle empty values', () => {
    const emptyContext = {
      nonce: '', cspSource: '', scriptUri: '', cssUri: '',
      tmp02: { hybridPort: 0, inferencePort: 0, running: false, uptime: 0, requestCount: 0 },
      tmp2: {}, tmp8: '', tmp9: false, tmp10: '', tmp11: '', tmp12: '', tmp12a: '',
      tmp17: '', tmp21: '', tmp25: '', tmp26: '', tmp27: '', tmp28: '', tmp29: '', tmp30: '',
      tmp31: '', tmp32: '', tmp3: '', tmp4: '', tmp5: false, tmp6: '',
      tmp34: '', tmp35: '', tmp36: ''
    };
    const html = renderSidebarHtml(emptyContext);
    assert.ok(html.length > 0, 'Should return HTML even if values are empty');
  });

  await t.test('should handle undefined values', () => {
    const minimalContext = {
      nonce: 'test',
      cspSource: 'vscode-resource:',
      scriptUri: 'script.js',
      cssUri: 'style.css',
      tmp02: { hybridPort: 3006, inferencePort: 3001, running: false, uptime: 0, requestCount: 0 },
      tmp2: {},
      tmp10: 'test-nonce',
      tmp11: 'vscode-resource:',
      tmp12: 'script.js',
      tmp12a: 'tailwind.css',
      tmp17: '#888',
      tmp21: '#444',
      tmp34: 'badge-warning',
      tmp35: 'Not Installed',
      tmp36: 'Waiting for logs...'
    };
    const html = renderSidebarHtml(minimalContext);
    assert.ok(html.length > 0, 'Should return HTML when some values are missing');
  });
});

test('DOM id integrity', async (t) => {
  const mockContext = {
    nonce: 'test-nonce',
    cspSource: 'vscode-resource:',
    scriptUri: 'script.js',
    cssUri: 'style.css',
    tmp02: { hybridPort: 3006, inferencePort: 3001, running: false, uptime: 0, requestCount: 0 },
    tmp2: {},
    tmp8: '',
    tmp9: false,
    tmp10: 'test-nonce',
    tmp11: 'vscode-resource:',
    tmp12: 'script.js',
    tmp12a: 'tailwind.css',
    tmp17: '#888',
    tmp21: '#444',
    tmp25: '', tmp26: '', tmp27: '', tmp28: '', tmp29: '', tmp30: '', tmp31: '', tmp32: '',
    tmp3: '', tmp4: '', tmp5: false, tmp6: '', tmp34: 'badge-warning', tmp35: 'Not Installed', tmp36: 'Waiting for logs...'
  };

  await t.test('should contain all critical DOM ids', () => {
    const html = renderSidebarHtml(mockContext);
    const criticalIds = [
      'tutorialBody',
      'tab-system', 'tab-config', 'tab-control',
      'cfgByok1Host', 'cfgByok1Key', 'cfgByok1Model', 'cfgByok1ThinkingEffort',
      'cfgByok2Host', 'cfgByok2Key', 'cfgByok2Model', 'cfgByok2ThinkingEffort',
      'cfgAnthropicPath', 'cfgOpenaiPath', 'cfgMaxTokens', 'cfgCompletionTimeoutMs',
      'cfgHybridPort', 'cfgInferencePort',
      'logBox', 'logPauseBtn',
      'advancedRouteBody'
    ];

    criticalIds.forEach(id => {
      assert.ok(html.includes(`id="${id}"`), `Should contain id="${id}"`);
    });
  });

  await t.test('should not have duplicate ids', () => {
    const html = renderSidebarHtml(mockContext);
    const idMatches = html.match(/id="([^"]+)"/g) || [];
    const ids = idMatches.map(m => m.match(/id="([^"]+)"/)[1]);
    const uniqueIds = new Set(ids);
    assert.strictEqual(ids.length, uniqueIds.size, 'Should not have duplicate DOM ids');
  });
});
