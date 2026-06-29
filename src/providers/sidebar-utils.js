'use strict';

/**
 * Sidebar pure utility functions
 *
 * Stateless helper functions extracted from sidebarProvider.js (do not depend on this / instance state).
 * Implementation is kept word-for-word consistent with the methods in the original Provider to ensure behavior remains unchanged.
 */

/**
 * Desensitize secret: keep the beginning and end fragments and mark the length
 */
function redactSecret(value) {
  const s = String(value || '').trim();
  if (!s) {
    return '';
  }
  if (s.length <= 8) {
    return s.slice(0, 2) + '***(' + s.length + ')';
  }
  return s.slice(0, 4) + '...' + s.slice(-4) + '(' + s.length + ')';
}

/**
 * Unix shell single quote escaping
 */
function shellQuote(arg) {
  return "'" + arg.replace(/'/g, "'\\''") + "'";
}

/**
 * Validate port value (empty value is considered valid, handled by default value)
 */
function isValidPortValue(value) {
  if (!value) {
    return true;
  }
  const n = Number.parseInt(value, 10);
  return Number.isInteger(n) && n > 0 && n <= 65535;
}

/**
 * Validate completion timeout (milliseconds, 2000~60000; empty value is considered valid)
 */
function isValidCompletionTimeoutValue(value) {
  if (!value) {
    return true;
  }
  const n = Number.parseInt(value, 10);
  return Number.isInteger(n) && n >= 2000 && n <= 60000;
}

/**
 * Construct environment check item
 */
function envCheckItem(id, name, status, detail, fixable) {
  return { id, name, status, detail, fixable };
}

/**
 * Diagnostic report: JSON code block
 */
function jsonBlock(obj) {
  return '```json\n' + JSON.stringify(obj, null, 2) + '\n```';
}

/**
 * Diagnostic report: text code block
 */
function textBlock(text) {
  return '```text\n' + (text || 'None') + '\n```';
}

module.exports = {
  redactSecret,
  shellQuote,
  isValidPortValue,
  isValidCompletionTimeoutValue,
  envCheckItem,
  jsonBlock,
  textBlock,
};
