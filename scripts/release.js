#!/usr/bin/env node

/**
 * Configuration-driven release script
 * Modify release.config.json and run directly to complete the release
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  red: '\x1b[31m',
  cyan: '\x1b[36m',
};

function log(message, color = colors.reset) {
  console.log(`${color}${message}${colors.reset}`);
}

function readConfig() {
  const configPath = path.join(__dirname, '..', 'release.config.json');

  if (!fs.existsSync(configPath)) {
    log('✗ release.config.json configuration file not found', colors.red);
    log('Please create a release.config.json file in the project root directory, example:', colors.yellow);
    log(JSON.stringify({
      version: '2.0.3',
      changeType: 'Fixed',
      changes: [
        'Fixed the issue where the proxy server failed to start',
        'Optimized error handling logic'
      ],
      autoPackage: true
    }, null, 2), colors.cyan);
    process.exit(1);
  }

  try {
    return JSON.parse(fs.readFileSync(configPath, 'utf-8'));
  } catch (error) {
    log(`✗ Configuration file parsing failed: ${error.message}`, colors.red);
    process.exit(1);
  }
}

function validateConfig(config) {
  if (!config.version || !config.version.match(/^\d+\.\d+\.\d+$/)) {
    log('✗ version format error, should be x.y.z format', colors.red);
    return false;
  }

  const validTypes = ['Added', 'Changed', 'Fixed', 'Deprecated', 'Removed', 'Security'];
  if (!config.changeType || !validTypes.includes(config.changeType)) {
    log(`✗ changeType invalid, should be one of: ${validTypes.join(', ')}`, colors.red);
    return false;
  }

  if (!Array.isArray(config.changes) || config.changes.length === 0) {
    log('✗ changes should be a non-empty array', colors.red);
    return false;
  }

  return true;
}

function updatePackageJson(newVersion) {
  const packagePath = path.join(__dirname, '..', 'package.json');
  const packageJson = JSON.parse(fs.readFileSync(packagePath, 'utf-8'));
  const oldVersion = packageJson.version;

  packageJson.version = newVersion;
  fs.writeFileSync(packagePath, JSON.stringify(packageJson, null, 2) + '\n');

  return oldVersion;
}

function updateChangelog(version, changeType, changes) {
  const changelogPath = path.join(__dirname, '..', 'CHANGELOG.md');
  const today = new Date().toISOString().split('T')[0];

  let changelog = fs.readFileSync(changelogPath, 'utf-8');

  const changeItems = changes.map(change => `- ${change}`).join('\n');
  const newEntry = `## [${version}] - ${today}

### ${changeType}
${changeItems}

`;

  const insertPos = changelog.indexOf('## [');
  if (insertPos !== -1) {
    changelog = changelog.slice(0, insertPos) + newEntry + changelog.slice(insertPos);
  } else {
    changelog += '\n' + newEntry;
  }

  fs.writeFileSync(changelogPath, changelog);
}

function runPackage() {
  log('\nStarting package...', colors.cyan);
  try {
    execSync('npm run package', { stdio: 'inherit' });
    return true;
  } catch (error) {
    log('\n✗ Packaging failed', colors.red);
    return false;
  }
}

function main() {
  log('\n🚀 Release Automation Script\n', colors.bright + colors.cyan);

  const config = readConfig();

  if (!validateConfig(config)) {
    process.exit(1);
  }

  const { version, changeType, changes, autoPackage } = config;

  const oldVersion = updatePackageJson(version);
  log(`✓ Updated package.json version: ${oldVersion} → ${version}`, colors.green);

  updateChangelog(version, changeType, changes);
  log(`✓ Updated CHANGELOG.md`, colors.green);

  log('\n📋 Release Summary:', colors.bright);
  log(`  Version: ${oldVersion} → ${version}`, colors.cyan);
  log(`  Type: ${changeType}`, colors.cyan);
  log(`  Changes:`, colors.cyan);
  changes.forEach(change => log(`    - ${change}`, colors.cyan));

  if (autoPackage) {
    const success = runPackage();
    if (!success) {
      process.exit(1);
    }
  }

  log('\n✅ Release completed!', colors.green);
  log('\nNext steps:', colors.cyan);
  if (!autoPackage) {
    log('  1. Run package: npm run package');
  }
  log(`  ${autoPackage ? '1' : '2'}. Test installation: code --install-extension build/devin-byok-plus-${version}.vsix`);
  log(`  ${autoPackage ? '2' : '3'}. Commit code: git add . && git commit -m "chore: release v${version}"`);
  log(`  ${autoPackage ? '3' : '4'}. Create tag: git tag v${version}`);
  log(`  ${autoPackage ? '4' : '5'}. Push code: git push && git push --tags\n`);
}

main();
