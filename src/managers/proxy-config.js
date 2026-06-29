/**
 * Proxy Configuration Management
 * Handles reading, writing, and migration of configuration files
 */

'use strict';

const fs = require('fs');
const path = require('path');
const os = require('os');

/**
 * Port parsing and validation
 */
function parsePort(value, defaultPort) {
  const num = Number.parseInt(String(value || ''), 10);
  if (Number.isInteger(num) && num > 0 && num <= 65535) {
    return num;
  }
  return defaultPort;
}

/**
 * Get Hybrid port
 */
function getHybridPort(config) {
  return parsePort(config?.HYBRID_PORT, 3006);
}

/**
 * Get Inference port
 */
function getInferencePort(config) {
  return parsePort(config?.INFERENCE_PORT, 3001);
}

/**
 * Extract ports from configuration
 */
function portsFromConfig(config) {
  return {
    hybridPort: getHybridPort(config),
    inferencePort: getInferencePort(config),
  };
}

/**
 * Remove URL protocol prefix
 */
function stripProtocol(url) {
  return String(url || '')
    .replace(/^https?:\/\//i, '')
    .replace(/\/+$/, '');
}

/**
 * Normalize system prompt path value
 */
function normalizeSystemPromptPathValue(rawPath) {
  if (!rawPath) return '';

  const normalized = String(rawPath).trim();
  if (!normalized) return '';

  // Expand user directory
  if (normalized.startsWith('~/')) {
    return path.join(os.homedir(), normalized.slice(2));
  }

  // Expand environment variables
  if (normalized.startsWith('$')) {
    const match = normalized.match(/^\$([A-Z_][A-Z0-9_]*)(.*)/i);
    if (match) {
      const envVar = match[1];
      const rest = match[2];
      const envValue = process.env[envVar];
      if (envValue) {
        return path.join(envValue, rest);
      }
    }
  }

  return normalized;
}

/**
 * Get completion timeout (milliseconds)
 */
function getCompletionTimeoutMs(config) {
  const val = config?.COMPLETION_TIMEOUT_MS;
  const num = Number.parseInt(String(val || ''), 10);
  if (Number.isInteger(num) && num >= 1000 && num <= 600000) {
    return num;
  }
  return 120000; // Default 2 minutes
}

/**
 * Get system prompt configuration path
 */
function getSystemPromptConfigPath(config) {
  const raw = config?.SYSTEM_PROMPT_PATH || '';
  return normalizeSystemPromptPathValue(raw);
}

/**
 * Resolve the actual path of the system prompt
 */
function getResolvedSystemPromptPath(config) {
  const configPath = getSystemPromptConfigPath(config);
  if (!configPath) return '';

  // If it is an absolute path and the file exists
  if (path.isAbsolute(configPath) && fs.existsSync(configPath)) {
    return configPath;
  }

  return '';
}

/**
 * Read .env configuration file
 */
function readEnvConfig(envFilePath) {
  if (!fs.existsSync(envFilePath)) {
    return {};
  }

  try {
    const content = fs.readFileSync(envFilePath, 'utf-8');
    const config = {};

    for (const line of content.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) {
        continue;
      }

      const match = trimmed.match(/^([A-Z_][A-Z0-9_]*)=(.*)$/i);
      if (match) {
        const key = match[1];
        let value = match[2].trim();

        // Remove quotes
        if ((value.startsWith('"') && value.endsWith('"')) ||
            (value.startsWith("'") && value.endsWith("'"))) {
          value = value.slice(1, -1);
        }

        config[key] = value;
      }
    }

    return config;
  } catch (error) {
    console.error('[ProxyConfig] Failed to read .env:', error);
    return {};
  }
}

/**
 * Write .env configuration file
 */
function writeEnvConfig(envFilePath, config) {
  const lines = ['# Devin BYOK Plus Configuration', '# Auto-generated', ''];

  const keys = Object.keys(config).sort();
  for (const key of keys) {
    const value = config[key];
    if (value === undefined || value === null) {
      continue;
    }

    // If the value contains special characters, add quotes
    const needsQuotes = /[\s"'$#\\]/.test(String(value));
    const quotedValue = needsQuotes ? `"${String(value).replace(/"/g, '\\"')}"` : value;

    lines.push(`${key}=${quotedValue}`);
  }

  lines.push(''); // Empty line at the end

  try {
    fs.writeFileSync(envFilePath, lines.join('\n'), 'utf-8');
    return true;
  } catch (error) {
    console.error('[ProxyConfig] Failed to write .env:', error);
    return false;
  }
}

/**
 * Build runtime configuration patch
 */
function buildRuntimeConfigPatch(config) {
  const patch = {};

  // Port configuration
  if (config.HYBRID_PORT) {
    patch.HYBRID_PORT = String(config.HYBRID_PORT);
  }
  if (config.INFERENCE_PORT) {
    patch.INFERENCE_PORT = String(config.INFERENCE_PORT);
  }

  // API configuration
  if (config.BYOK_1_HOST) {
    patch.BYOK_1_HOST = stripProtocol(config.BYOK_1_HOST);
  }
  if (config.BYOK_1_KEY) {
    patch.BYOK_1_KEY = config.BYOK_1_KEY;
  }
  if (config.BYOK_1_MODEL) {
    patch.BYOK_1_MODEL = config.BYOK_1_MODEL;
  }

  if (config.BYOK_2_HOST) {
    patch.BYOK_2_HOST = stripProtocol(config.BYOK_2_HOST);
  }
  if (config.BYOK_2_KEY) {
    patch.BYOK_2_KEY = config.BYOK_2_KEY;
  }
  if (config.BYOK_2_MODEL) {
    patch.BYOK_2_MODEL = config.BYOK_2_MODEL;
  }

  // Timeout configuration
  if (config.COMPLETION_TIMEOUT_MS) {
    patch.COMPLETION_TIMEOUT_MS = String(config.COMPLETION_TIMEOUT_MS);
  }

  // System prompt configuration
  if (config.SYSTEM_PROMPT_PATH) {
    patch.SYSTEM_PROMPT_PATH = config.SYSTEM_PROMPT_PATH;
  }
  if (config.SYSTEM_PROMPT_OVERRIDE) {
    patch.SYSTEM_PROMPT_OVERRIDE = config.SYSTEM_PROMPT_OVERRIDE;
  }

  return patch;
}

module.exports = {
  parsePort,
  getHybridPort,
  getInferencePort,
  portsFromConfig,
  stripProtocol,
  normalizeSystemPromptPathValue,
  getCompletionTimeoutMs,
  getSystemPromptConfigPath,
  getResolvedSystemPromptPath,
  readEnvConfig,
  writeEnvConfig,
  buildRuntimeConfigPatch,
};
