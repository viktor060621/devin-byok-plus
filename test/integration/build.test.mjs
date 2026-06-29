/**
 * Build process test
 * Verify the integrity of CSS, HTML, and JS build artifacts
 */

import { test } from 'node:test';
import assert from 'node:assert';
import { readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execSync } from 'node:child_process';
import { createRequire } from 'node:module';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const projectRoot = join(__dirname, '../..');
const require = createRequire(import.meta.url);

test('Build Artifact Integrity', async (t) => {
  await t.test('dist/extension.js should exist', () => {
    const distPath = join(projectRoot, 'dist/extension.js');
    assert.ok(existsSync(distPath), 'dist/extension.js should exist');
  });

  await t.test('Built CSS should contain Tailwind', () => {
    const distCssPath = join(projectRoot, 'resources/webviews/sidebar.css');
    if (existsSync(distCssPath)) {
      const css = readFileSync(distCssPath, 'utf-8');
      // Tailwind will generate many utility classes after building
      assert.ok(css.length > 10000, 'Tailwind built CSS should be large (> 10KB)');
    }
  });
});

test('Source File Structure', async (t) => {
  await t.test('Key source files should exist', () => {
    const files = [
      'src/views/sidebarTemplate.js',
      'src/views/styles/sidebar.css',
      'resources/webviews/sidebar.js',
      'tailwind.config.js'
    ];

    files.forEach(file => {
      const filePath = join(projectRoot, file);
      assert.ok(existsSync(filePath), `${file} should exist`);
    });
  });

  await t.test('Backup files should not exist', () => {
    const backupFiles = [
      'src/providers/sidebarProvider.js.bak',
      'src/providers/sidebarProvider.js.bak2',
      'src/views/sidebarTemplate.js.bak',
      'src/views/sidebarTemplate.js.bak3'
    ];

    backupFiles.forEach(file => {
      const filePath = join(projectRoot, file);
      assert.ok(!existsSync(filePath), `Backup file ${file} should not exist`);
    });
  });
});

test('Code Quality', async (t) => {
  await t.test('sidebarTemplate.js should not have syntax errors', () => {
    try {
      const templatePath = join(projectRoot, 'src/views/sidebarTemplate.js');
      require(templatePath);
      assert.ok(true, 'sidebarTemplate.js can be loaded normally');
    } catch (error) {
      assert.fail(`sidebarTemplate.js has syntax errors: ${error.message}`);
    }
  });

  await t.test('sidebar.css should not have obvious syntax errors', () => {
    const cssPath = join(projectRoot, 'src/views/styles/sidebar.css');
    const css = readFileSync(cssPath, 'utf-8');

    // Check for unclosed braces
    const openBraces = (css.match(/{/g) || []).length;
    const closeBraces = (css.match(/}/g) || []).length;
    assert.strictEqual(openBraces, closeBraces, 'CSS braces should match');
  });
});

test('Backward Compatibility', async (t) => {
  await t.test('sidebarProvider.js should be able to require sidebarTemplate normally', () => {
    const providerPath = join(projectRoot, 'src/providers/sidebarProvider.js');
    const providerCode = readFileSync(providerPath, 'utf-8');

    assert.ok(
      providerCode.includes('sidebarTemplate') || providerCode.includes('./views/sidebarTemplate'),
      'sidebarProvider should import sidebarTemplate'
    );
  });

  await t.test('All original DOM ids should be preserved', () => {
    // After modularization, HTML is scattered in templates/partials, need to render before validation
    const { renderSidebarHtml } = require(join(projectRoot, 'src/views/sidebarTemplate.js'));
    const html = renderSidebarHtml({
      nonce: 'n', cspSource: 'c', scriptUri: 's.js', cssUri: 'c.css',
      tmp02: { hybridPort: 3006, inferencePort: 3001, running: false, uptime: 0, requestCount: 0 },
      tmp2: {}, tmp8: '', tmp9: false, tmp10: 'n', tmp11: 'c', tmp12: 's.js', tmp12a: 't.css',
      tmp16: '#888', tmp17: '#888', tmp21: '#444',
      tmp25: '', tmp26: '', tmp27: '', tmp28: '', tmp29: '', tmp30: '', tmp31: '', tmp32: '',
      tmp3: '', tmp4: '', tmp5: false, tmp6: '', tmp34: 'badge-warning', tmp35: 'Not Installed', tmp36: 'Waiting for logs...'
    });

    // Baseline core ids
    const baselineIds = [
      'tutorialBody', 'mainPanel', 'environmentCheckResult',
      'proxyActionState', 'configActionState', 'patchActionState',
      'cfgApiMode', 'cfgByok1Host', 'cfgByok1Key', 'cfgByok1Model',
      'cfgByok1ThinkingEffort', 'cfgByok2Host', 'cfgByok2Key',
      'cfgByok2Model', 'cfgByok2ThinkingEffort', 'cfgHybridPort',
      'cfgInferencePort', 'cfgAutoStartProxy', 'proxyControlButtons',
      'proxyStatusTitle', 'statPort', 'statUptime', 'statRequests',
      'patchBadge', 'patchPathDisplay', 'patchApiUrl', 'patchInferenceUrl',
      'patchActionButtons', 'logBox', 'copyToast'
    ];

    baselineIds.forEach(id => {
      assert.ok(
        html.includes(`id="${id}"`),
        `Should contain baseline id: ${id}`
      );
    });
  });
});
,
test('Feature completeness verification', async (t) => {
  await t.test('All new feature actions should be defined', () => {
    const sidebarPath = join(projectRoot, 'resources/webviews/sidebar.js');
    const sidebarCode = readFileSync(sidebarPath, 'utf-8');

    const newActions = [
      'saveConfig',
      'clearLogs',
      'toggleLogPause'
    ];

    newActions.forEach(action => {
      assert.ok(
        sidebarCode.includes(`"${action}"`) || sidebarCode.includes(`'${action}'`),
        `sidebar.js should handle ${action} action`
      );
    });
  });

  await t.test('Log pause feature should be correctly implemented', () => {
    const sidebarPath = join(projectRoot, 'resources/webviews/sidebar.js');
    const sidebarCode = readFileSync(sidebarPath, 'utf-8');

    // Check if pause status is checked when appending logs
    assert.ok(
      sidebarCode.includes('paused'),
      'Should check log pause status'
    );
  });
});

test('Modular template structure', async (t) => {
  await t.test('Templates main file and loader should exist', () => {
    assert.ok(existsSync(join(projectRoot, 'src/views/templates/sidebar.html')), 'sidebar.html should exist');
    assert.ok(existsSync(join(projectRoot, 'src/views/templates/index.js')), 'Template loader index.js should exist');
  });

  await t.test('All partial fragments should exist', () => {
    const partials = ['tutorial.html', 'config-tab.html', 'system-tab.html', 'control-tab.html'];
    partials.forEach(p => {
      assert.ok(
        existsSync(join(projectRoot, 'src/views/templates/partials', p)),
        `partial ${p} should exist`
      );
    });
  });
});
