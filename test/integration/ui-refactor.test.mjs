/**
 * UI Refactor Integration Tests
 * Tests whether the newly added UI features are working correctly
 */

import { test } from 'node:test';
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const projectRoot = join(__dirname, '../..');
const require = createRequire(import.meta.url);

// Render sidebar HTML (after modularization, HTML is in templates/partials, needs rendering for validation)
function renderHtml() {
  const { renderSidebarHtml } = require(join(projectRoot, 'src/views/sidebarTemplate.js'));
  return renderSidebarHtml({
    nonce: 'n', cspSource: 'c', scriptUri: 's.js', cssUri: 'c.css',
    tmp02: { hybridPort: 3006, inferencePort: 3001, running: false, uptime: 0, requestCount: 0 },
    tmp2: {}, tmp8: '', tmp9: false, tmp10: 'n', tmp11: 'c', tmp12: 's.js', tmp12a: 't.css',
    tmp16: '#888', tmp17: '#888', tmp21: '#444',
    tmp25: '', tmp26: '', tmp27: '', tmp28: '', tmp29: '', tmp30: '', tmp31: '', tmp32: '',
    tmp3: '', tmp4: '', tmp5: false, tmp6: '', tmp34: 'badge-warning', tmp35: 'Not Installed', tmp36: 'Waiting for logs...'
  });
}

test('CSS File Integrity', async (t) => {
  await t.test('sidebar.css should exist', () => {
    const cssPath = join(projectRoot, 'src/views/styles/sidebar.css');
    const css = readFileSync(cssPath, 'utf-8');
    assert.ok(css.length > 0, 'CSS file should have content');
  });

  await t.test('Should contain critical CSS classes', () => {
    const cssPath = join(projectRoot, 'src/views/styles/sidebar.css');
    const css = readFileSync(cssPath, 'utf-8');

    const criticalClasses = [
      '.card', '.card-head',
      '.btn', '.btn-p', '.btn-d', '.btn-s',
      '.tabs', '.tab-btn', '.tab-content',
      '.log-box', '.log-line',
      '.fg', '.btns'
    ];

    criticalClasses.forEach(className => {
      assert.ok(css.includes(className), `CSS should contain ${className}`);
    });
  });

  await t.test('Should contain Tailwind directives', () => {
    const cssPath = join(projectRoot, 'src/views/styles/sidebar.css');
    const css = readFileSync(cssPath, 'utf-8');

    assert.ok(css.includes('@tailwind base'), 'Should contain @tailwind base');
    assert.ok(css.includes('@tailwind components'), 'Should contain @tailwind components');
    assert.ok(css.includes('@tailwind utilities'), 'Should contain @tailwind utilities');
  });
});
,
test('Tailwind configuration', async (t) => {
  await t.test('tailwind.config.js should exist', () => {
    const configPath = join(projectRoot, 'tailwind.config.js');
    const config = readFileSync(configPath, 'utf-8');
    assert.ok(config.length > 0, 'Tailwind config should have content');
  });

  await t.test('Should configure correct content paths', () => {
    const configPath = join(projectRoot, 'tailwind.config.js');
    const config = readFileSync(configPath, 'utf-8');
    // After modularization, templates include .html; content should cover js and html under views
    assert.ok(config.includes('src/views/**/*.{js,html}'), 'Should scan js and html under views');
    assert.ok(config.includes('resources/webviews/**/*.js'), 'Should include webviews directory');
  });
});

test('sidebarTemplate.js module exports', async (t) => {
  await t.test('Should export renderSidebarHtml function', async () => {
    const templatePath = join(projectRoot, 'src/views/sidebarTemplate.js');
    const templateCode = readFileSync(templatePath, 'utf-8');

    assert.ok(templateCode.includes('renderSidebarHtml'), 'Should define renderSidebarHtml function');
    assert.ok(templateCode.includes('module.exports'), 'Should export function');
    assert.ok(templateCode.includes('renderSidebarHtml'), 'Should export renderSidebarHtml');
  });

  await t.test('Should import required dependencies', async () => {
    const templatePath = join(projectRoot, 'src/views/sidebarTemplate.js');
    const templateCode = readFileSync(templatePath, 'utf-8');

    assert.ok(templateCode.includes('sidebarHtml'), 'Should import sidebarHtml module');
    assert.ok(templateCode.includes('thinkingEffort'), 'Should import thinkingEffort module');
  });
});

test('sidebar.js event handling', async (t) => {
  await t.test('Should contain saveConfig handler', () => {
    const sidebarPath = join(projectRoot, 'resources/webviews/sidebar.js');
    const sidebarCode = readFileSync(sidebarPath, 'utf-8');
    assert.ok(sidebarCode.includes('saveConfig'), 'Should have saveConfig handler');
  });

  await t.test('Should contain clearLogs handler', () => {
    const sidebarPath = join(projectRoot, 'resources/webviews/sidebar.js');
    const sidebarCode = readFileSync(sidebarPath, 'utf-8');
    assert.ok(sidebarCode.includes('clearLogs'), 'Should have clearLogs handler');
  });

  await t.test('Should contain toggleLogPause handler', () => {
    const sidebarPath = join(projectRoot, 'resources/webviews/sidebar.js');
    const sidebarCode = readFileSync(sidebarPath, 'utf-8');
    assert.ok(sidebarCode.includes('toggleLogPause'), 'Should have toggleLogPause handler');
  });

  await t.test('Should check log pause status', () => {
    const sidebarPath = join(projectRoot, 'resources/webviews/sidebar.js');
    const sidebarCode = readFileSync(sidebarPath, 'utf-8');
    assert.ok(sidebarCode.includes('paused'), 'Should check pause status');
  });
});

test('Tab order configuration', async (t) => {
  await t.test('Default tab should be tab-config', () => {
    const sidebarPath = join(projectRoot, 'resources/webviews/sidebar.js');
    const sidebarCode = readFileSync(sidebarPath, 'utf-8');
    // Requirement: config first, default to config connection page
    assert.ok(sidebarCode.includes('"tab-config"'), 'Default tab should be tab-config');
  });

  await t.test('Shortcuts should map to the correct tab', () => {
    const sidebarPath = join(projectRoot, 'resources/webviews/sidebar.js');
    const sidebarCode = readFileSync(sidebarPath, 'utf-8');
    // Cmd+1 → tab-config, Cmd+2 → tab-system, Cmd+3 → tab-control
    assert.ok(sidebarCode.includes('tab-config') && sidebarCode.includes('tab-system') && sidebarCode.includes('tab-control'), 'Shortcuts should map to all tabs');
  });
});

test('HTML template tab order', async (t) => {
  const html = renderHtml();

  await t.test('Config connection should be the first tab', () => {
    const configTabIndex = html.indexOf('data-tab="tab-config"');
    const systemTabIndex = html.indexOf('data-tab="tab-system"');
    const controlTabIndex = html.indexOf('data-tab="tab-control"');

    assert.ok(configTabIndex > 0, 'Should have config connection tab');
    assert.ok(configTabIndex < systemTabIndex, 'Config connection should be before system patches');
    assert.ok(systemTabIndex < controlTabIndex, 'System patches should be before control status');
  });

  await t.test('Config connection tab should have active class', () => {
    const configTabMatch = html.match(/data-tab="tab-config"[^>]*>/);
    assert.ok(configTabMatch, 'Should find config connection tab');
    const buttonTag = html.substring(
      html.lastIndexOf('<button', configTabMatch.index),
      configTabMatch.index + configTabMatch[0].length
    );
    assert.ok(buttonTag.includes('active'), 'Config connection tab should have active class');
  });
});

test('Usage tutorial expanded by default', async (t) => {
  const html = renderHtml();

  await t.test('Usage tutorial should have icon', () => {
    assert.ok(html.includes('📖 Usage Tutorial'), 'Should have book icon');
  });

  await t.test('Usage tutorial should not have collapsed class', () => {
    const tutorialToggle = html.match(/data-ws-toggle="tutorialBody"[^>]*>/);
    assert.ok(tutorialToggle, 'Should find usage tutorial toggle button');
    const toggleSpan = html.substring(
      html.lastIndexOf('<span', tutorialToggle.index),
      tutorialToggle.index + tutorialToggle[0].length
    );
    assert.ok(!toggleSpan.includes('collapsed'), 'Usage tutorial should not have collapsed class');
  });

  await t.test('tutorialBody should not have hidden class', () => {
    const tutorialBodyMatch = html.match(/id="tutorialBody"[^>]*>/);
    assert.ok(tutorialBodyMatch, 'Should find tutorialBody');
    const bodyDiv = html.substring(
      html.lastIndexOf('<div', tutorialBodyMatch.index),
      tutorialBodyMatch.index + tutorialBodyMatch[0].length
    );
    assert.ok(!bodyDiv.includes('hidden'), 'tutorialBody should not have hidden class');
  });
});

test('Advanced routing config visibility', async (t) => {
  const html = renderHtml();

  await t.test('Should have advanced routing collapsible area', () => {
    assert.ok(html.includes('Advanced Routing Config'), 'Should have advanced routing title');
    assert.ok(html.includes('advancedRouteBody'), 'Should have collapsible area id');
  });

  await t.test('Should have 4 config items', () => {
    assert.ok(html.includes('cfgAnthropicPath'), 'Should have Anthropic path');
    assert.ok(html.includes('cfgOpenaiPath'), 'Should have OpenAI path');
    assert.ok(html.includes('cfgMaxTokens'), 'Should have max Token');
    assert.ok(html.includes('cfgCompletionTimeoutMs'), 'Should have timeout config');
  });

  await t.test('Config items should be input not hidden', () => {
    const anthropicMatch = html.match(/id="cfgAnthropicPath"[^>]*>/);
    assert.ok(anthropicMatch, 'Should find cfgAnthropicPath');
    const inputTag = html.substring(
      html.lastIndexOf('<input', anthropicMatch.index),
      anthropicMatch.index + anthropicMatch[0].length
    );
    assert.ok(inputTag.includes('type="text"'), 'cfgAnthropicPath should be text input');
  });
});

test('Log feature completeness', async (t) => {
  const html = renderHtml();

  await t.test('Log should be in control status tab', () => {
    const controlTabStart = html.indexOf('id="tab-control"');
    const logBoxIndex = html.indexOf('id="logBox"');
    assert.ok(controlTabStart > 0, 'Should have control status tab');
    assert.ok(logBoxIndex > controlTabStart, 'Log should be inside control status tab');
  });

  await t.test('Log height should be 300px', () => {
    const logBoxMatch = html.match(/id="logBox"[^>]*>/);
    assert.ok(logBoxMatch, 'Should find logBox');
    const logDiv = html.substring(
      html.lastIndexOf('<div', logBoxMatch.index),
      logBoxMatch.index + logBoxMatch[0].length
    );
    assert.ok(logDiv.includes('300px'), 'Log height should be 300px');
  });

  await t.test('Should have log control buttons', () => {
    assert.ok(html.includes('data-ws-action="clearLogs"'), 'Should have clear button');
    assert.ok(html.includes('data-ws-action="toggleLogPause"'), 'Should have pause button');
    assert.ok(html.includes('data-ws-action="copyLogs"'), 'Should have copy button');
  });
});
