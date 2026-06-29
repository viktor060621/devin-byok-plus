#!/usr/bin/env node

/**
 * VS Code Extension Packaging Script
 * Used to build .vsix installation packages
 */

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

// ANSI color codes
const colors = {
  reset: '\\x1b[0m',
  bright: '\\x1b[1m',
  green: '\\x1b[32m',
  yellow: '\\x1b[33m',
  red: '\\x1b[31m',
  cyan: '\\x1b[36m',
};

function log(message, color = colors.reset) {
  console.log(`${color}${message}${colors.reset}`);
}

function exec(command, options = {}) {
  try {
    return execSync(command, {
      stdio: 'inherit',
      encoding: 'utf-8',
      ...options
    });
  } catch (error) {
    log(`✗ Command execution failed: ${command}`, colors.red);
    throw error;
  }
}

function checkFile(filePath, description) {
  if (!fs.existsSync(filePath)) {
    log(`✗ Missing file: ${description} (${filePath})`, colors.red);
    return false;
  }
  log(`✓ Check passed: ${description}`, colors.green);
  return true;
}

function main() {
  log('\\n🚀 Starting VS Code extension packaging...\\n', colors.bright + colors.cyan);

  const rootDir = path.resolve(__dirname, '..');
  process.chdir(rootDir);

  // 1. Execute build
  log('🔨 Step 1: Building project', colors.bright);
  try {
    exec('node scripts/build.js');
    log('✓ Build complete', colors.green);
  } catch (error) {
    log('✗ Build failed', colors.red);
    process.exit(1);
  }

  // 2. Check required files
  log('\\n📋 Step 2: Checking required files', colors.bright);
  const requiredFiles = [
    ['package.json', 'package.json'],
    ['src/extension.js', 'Extension entry file'],
    ['README.md', 'README documentation'],
    ['LICENSE.txt', 'License file'],
    ['CHANGELOG.md', 'Changelog'],
    ['resources/icons/icon.png', 'Extension icon (PNG format)'],
  ];

  let allFilesExist = true;
  for (const [file, desc] of requiredFiles) {
    if (!checkFile(path.join(rootDir, file), desc)) {
      allFilesExist = false;
    }
  }

  if (!allFilesExist) {
    log('\\n✗ File check failed, please add the missing files', colors.red);
    process.exit(1);
  }

  // 3. Read version information
  log('\\n📦 Step 3: Reading version information', colors.bright);
  const packageJson = JSON.parse(fs.readFileSync('package.json', 'utf-8'));
  const { name, version, publisher } = packageJson;
  log(`  Extension Name: ${name}`, colors.cyan);
  log(`  Version: ${version}`, colors.cyan);
  log(`  Publisher: ${publisher}`, colors.cyan);

  // 4. Check and install vsce
  log('\\n🔧 Step 4: Checking packaging tools', colors.bright);
  try {
    execSync('npx vsce --version', { stdio: 'pipe' });
    log('✓ vsce tool is ready', colors.green);
  } catch {
    log('⚠ vsce not installed, will download automatically using npx', colors.yellow);
  }

  // 5. Prepare build directory
  log('\\n📁 Step 5: Preparing build directory', colors.bright);
  const buildDir = path.join(rootDir, 'build');

  // Create build directory (if it doesn't exist)
  if (!fs.existsSync(buildDir)) {
    fs.mkdirSync(buildDir, { recursive: true });
    log('✓ Created build directory', colors.green);
  }

  // Clean up old .vsix files in build directory
  const oldVsixInBuild = fs.readdirSync(buildDir).filter(f => f.endsWith('.vsix'));
  if (oldVsixInBuild.length > 0) {
    oldVsixInBuild.forEach(file => {
      fs.unlinkSync(path.join(buildDir, file));
      log(`  Deleted old file: build/${file}`, colors.yellow);
    });
  }

  // Clean up old .vsix files in root directory
  const oldVsixInRoot = fs.readdirSync(rootDir).filter(f => f.endsWith('.vsix'));
  if (oldVsixInRoot.length > 0) {
    oldVsixInRoot.forEach(file => {
      fs.unlinkSync(path.join(rootDir, file));
      log(`  Deleted temporary file: ${file}`, colors.yellow);
    });
  }

  if (oldVsixInBuild.length === 0 && oldVsixInRoot.length === 0) {
    log('✓ No cleanup needed', colors.green);
  }

  // 6. Execute packaging
  log('\\n📦 Step 6: Executing packaging', colors.bright);
  const outputFile = `${name}-${version}.vsix`;

  try {
    exec('npx @vscode/vsce package --no-dependencies');
    log(`\\n✓ Packaging successful!`, colors.green);
  } catch (error) {
    log('\\n✗ Packaging failed', colors.red);
    process.exit(1);
  }

  // 7. Move to build directory
  log('\\n📦 Step 7: Moving to build directory', colors.bright);
  const sourceFile = path.join(rootDir, outputFile);
  const targetFile = path.join(buildDir, outputFile);

  if (fs.existsSync(sourceFile)) {
    fs.renameSync(sourceFile, targetFile);
    log(`✓ Moved to: build/${outputFile}`, colors.green);
  } else {
    log('✗ Packaging file not found', colors.red);
    process.exit(1);
  }

  // 8. Verify packaging result
  log('\\n✅ Step 8: Verifying packaging result', colors.bright);
  if (fs.existsSync(targetFile)) {
    const stats = fs.statSync(targetFile);
    const sizeInMB = (stats.size / 1024 / 1024).toFixed(2);
    log(`✓ Installation package generated: ${outputFile}`, colors.green);
    log(`  File size: ${sizeInMB} MB`, colors.cyan);
    log(`  Save path: ${targetFile}`, colors.cyan);
  } else {
    log('✗ Verification failed', colors.red);
    process.exit(1);
  }

  // 9. Display installation instructions
  log('\\n📖 Installation Instructions:', colors.bright);
  log(`  Method 1 - GUI Installation:`, colors.cyan);
  log(`    1. Open VS Code`, colors.cyan);
  log(`    2. Open Extensions panel (Ctrl+Shift+X or Cmd+Shift+X)`, colors.cyan);
  log(`    3. Click the "..." menu in the top right corner`, colors.cyan);
  log(`    4. Select "Install from VSIX..."`, colors.cyan);
  log(`    5. Select file: build/${outputFile}`, colors.cyan);
  log(`\\n  Method 2 - Command Line Installation:`, colors.cyan);
  log(`    code --install-extension build/${outputFile}`, colors.cyan);

  log('\\n🎉 Packaging process complete!\\n', colors.bright + colors.green);
}

// Execute main function
try {
  main();
} catch (error) {
  log(`\\n✗ Error during packaging process: ${error.message}`, colors.red);
  process.exit(1);
}
