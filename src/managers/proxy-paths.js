/**
 * Proxy Path Management
 * Handles finding and managing the proxy root directory, configuration directory, and file paths
 */

'use strict';

const fs = require('fs');
const path = require('path');
const os = require('os');
const vscode = require('vscode');

/**
 * Find the proxy-scripts root directory
 */
function findProxyRoot(extensionPath) {
  // Check extension sibling directory (development mode)
  const parentDir = path.dirname(extensionPath);
  if (fs.existsSync(path.join(parentDir, 'src', 'hybrid-server.js'))) {
    return parentDir;
  }

  // Check bundled location
  const bundledRoot = getBundledProxyRoot(extensionPath);
  if (bundledRoot) {
    return bundledRoot;
  }

  // Check workspace
  const workspaceRoot = findWorkspaceProxyRoot();
  if (workspaceRoot) {
    return workspaceRoot;
  }

  // Default to returning the proxy-scripts directory
  return path.join(extensionPath, 'proxy-scripts');
}

/**
 * Get the bundled proxy root directory
 */
function getBundledProxyRoot(extensionPath) {
  const proxyScriptsDir = path.join(extensionPath, 'proxy-scripts');
  if (fs.existsSync(path.join(proxyScriptsDir, 'src', 'hybrid-server.js'))) {
    return proxyScriptsDir;
  }
  return null;
}

/**
 * Find proxy-scripts in the workspace
 */
function findWorkspaceProxyRoot() {
  const workspaceFolders = vscode.workspace.workspaceFolders;
  if (!workspaceFolders || workspaceFolders.length === 0) {
    return null;
  }

  for (const folder of workspaceFolders) {
    const candidates = [
      path.join(folder.uri.fsPath, 'proxy-scripts'),
      path.join(folder.uri.fsPath, 'devin-byok-plus', 'proxy-scripts'),
    ];

    for (const candidate of candidates) {
      if (fs.existsSync(path.join(candidate, 'src', 'hybrid-server.js'))) {
        return candidate;
      }
    }
  }

  return null;
}

/**
 * Whether to use persistent user configuration
 */
function usesPersistentUserConfig() {
  return true; // Use persistent configuration by default
}

/**
 * Get user configuration directory
 */
function getUserConfigDir() {
  return path.join(os.homedir(), '.devin-byok-plus');
}

/**
 * Ensure user configuration directory exists
 */
function ensureUserConfigDir() {
  const dir = getUserConfigDir();
  if (!fs.existsSync(dir)) {
    try {
      fs.mkdirSync(dir, { recursive: true });
    } catch (error) {
      console.error('[ProxyPaths] Failed to create user config dir:', error);
    }
  }
  return dir;
}

/**
 * Get default system prompt file path
 */
function getDefaultSystemPromptFilePath() {
  const configDir = ensureUserConfigDir();
  return path.join(configDir, 'system-prompt.md');
}

/**
 * Find legacy .env configuration file candidates
 */
function findLegacyEnvCandidates(proxyRoot) {
  const candidates = [];

  // Current proxy-scripts directory
  candidates.push(path.join(proxyRoot, '.env'));

  // User configuration directory (legacy versions)
  const oldConfigDirs = [
    path.join(os.homedir(), '.devin-byok-plus'),
    path.join(os.homedir(), '.windsurf-byok-plus'),
  ];

  for (const dir of oldConfigDirs) {
    if (fs.existsSync(dir)) {
      candidates.push(path.join(dir, '.env'));
    }
  }

  return candidates.filter((p) => fs.existsSync(p));
}

/**
 * Find legacy system prompt file candidates
 */
function findLegacySystemPromptCandidates() {
  const candidates = [];

  const oldConfigDirs = [
    path.join(os.homedir(), '.devin-byok-plus'),
    path.join(os.homedir(), '.windsurf-byok-plus'),
  ];

  for (const dir of oldConfigDirs) {
    const promptFile = path.join(dir, 'system-prompt.md');
    if (fs.existsSync(promptFile)) {
      candidates.push(promptFile);
    }
  }

  return candidates;
}

/**
 * Get .env file path
 */
function getEnvFilePath(proxyRoot) {
  if (usesPersistentUserConfig()) {
    const configDir = ensureUserConfigDir();
    return path.join(configDir, '.env');
  }
  return path.join(proxyRoot, '.env');
}

/**
 * Migrate legacy configuration if needed
 */
function migrateUserConfigIfNeeded(proxyRoot) {
  if (!usesPersistentUserConfig()) {
    return;
  }

  const newEnvPath = getEnvFilePath(proxyRoot);

  // If new configuration already exists, no migration needed
  if (fs.existsSync(newEnvPath)) {
    return;
  }

  // Find legacy .env
  const legacyEnvFiles = findLegacyEnvCandidates(proxyRoot);
  if (legacyEnvFiles.length > 0) {
    try {
      // Copy the first configuration file found
      fs.copyFileSync(legacyEnvFiles[0], newEnvPath);
      console.log('[ProxyPaths] Migrated .env from:', legacyEnvFiles[0]);
    } catch (error) {
      console.error('[ProxyPaths] Failed to migrate .env:', error);
    }
  }

  // Migrate system prompt
  const newPromptPath = getDefaultSystemPromptFilePath();
  if (!fs.existsSync(newPromptPath)) {
    const legacyPromptFiles = findLegacySystemPromptCandidates();
    if (legacyPromptFiles.length > 0) {
      try {
        fs.copyFileSync(legacyPromptFiles[0], newPromptPath);
        console.log('[ProxyPaths] Migrated system-prompt.md from:', legacyPromptFiles[0]);
      } catch (error) {
        console.error('[ProxyPaths] Failed to migrate system-prompt.md:', error);
      }
    }
  }
}

module.exports = {
  findProxyRoot,
  getBundledProxyRoot,
  findWorkspaceProxyRoot,
  usesPersistentUserConfig,
  getUserConfigDir,
  ensureUserConfigDir,
  getDefaultSystemPromptFilePath,
  findLegacyEnvCandidates,
  findLegacySystemPromptCandidates,
  getEnvFilePath,
  migrateUserConfigIfNeeded,
};
