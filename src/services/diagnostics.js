'use strict';

/**
 * Diagnostic primitives: probe response classifier + diagnostic model route resolution + stateless analysis/text processing
 *
 * Pure functions extracted from sidebarProvider.js (string analysis + constant table lookup + file reading, no this instance state).
 * Heavy I/O orchestration (checkManagedEnvironment / createDiagnosticReport etc.) remains in the Provider.
 * Implementation preserved line by line to ensure behavior remains unchanged.
 */

const fs = require('fs');
const { envCheckItem, redactSecret } = require('../providers/sidebar-utils');

const DIAGNOSTIC_OPENAI_PREFIXES = ['gpt-', 'MODEL_GPT'];

const DIAGNOSTIC_MODEL_MAP = {
  'gpt-5-4-low': 'gpt-5.4',
  'gpt-5-4-high': 'gpt-5.4',
  'gpt-5-4-xhigh': 'gpt-5.4',
  'gpt-5-4-xhigh-priority': 'gpt-5.4',
  MODEL_GPT_4O: 'gpt-4o',
  MODEL_GPT_4O_MINI: 'gpt-4o-mini',
  MODEL_CLAUDE_3_5_SONNET: 'claude-sonnet-4-20250514',
  MODEL_CLAUDE_3_5_HAIKU: 'claude-3-5-haiku-20241022',
  MODEL_CLAUDE_3_OPUS: '__DEFAULT__',
  MODEL_CLAUDE_4_OPUS: '__DEFAULT__',
  MODEL_CLAUDE_4_OPUS_BYOK: '__DEFAULT__',
  MODEL_CLAUDE_4_OPUS_THINKING_BYOK: '__DEFAULT__',
  MODEL_CLAUDE_OPUS_4: '__DEFAULT__',
  MODEL_CLAUDE_OPUS_4_1: '__DEFAULT__',
  MODEL_CLAUDE_SONNET_4: 'claude-sonnet-4-20250514',
  MODEL_SWE_1: 'claude-sonnet-4-20250514',
  MODEL_SWE_1_5: 'claude-sonnet-4-20250514',
  MODEL_SWE_1_5_SLOW: 'claude-sonnet-4-20250514',
  MODEL_CHAT_11121: '__DEFAULT__',
  'claude-opus-4-6-thinking': 'claude-opus-4-6-thinking',
  'claude-opus-4-7-thinking': 'claude-opus-4-7-thinking',
  'claude-opus-4-8-thinking': 'claude-opus-4-8-thinking',
  'claude-opus-4-6': 'claude-opus-4-6',
  'claude-opus-4-7': 'claude-opus-4-7',
  'claude-opus-4-8': 'claude-opus-4-8',
  'claude-sonnet-4-6-thinking': 'claude-sonnet-4-20250514-thinking',
  MODEL_GOOGLE_GEMINI_2_5_FLASH: '__DEFAULT__',
  MODEL_GOOGLE_GEMINI_2_5_PRO: '__DEFAULT__',
  MODEL_CHAT: '__DEFAULT__',
};

/**
 * Parse probe response body, extract error type/message summary
 */
function classifyProbeBody(body) {
  const s = String(body || '').trim();
  if (!s) {
    return 'No response body';
  }
  const dataLine = s
    .split(/\r?\n/)
    .map((l) => l.trim())
    .find((l) => l.startsWith('data:') && !/^data:\s*\[DONE\]/i.test(l));
  const payload = (dataLine ? dataLine.replace(/^data:\s*/i, '') : s).trim();
  try {
    const obj = JSON.parse(payload);
    const err = obj?.error || obj;
    const code = err?.type || err?.code || obj?.code || '';
    const msg = err?.message || obj?.message || obj?.error_description || '';
    const combined = [code, msg].filter(Boolean).join('：');
    if (combined) {
      return combined.slice(0, 360);
    }
  } catch {}
  return s.replace(/\s+/g, ' ').slice(0, 360);
}

/**
 * Classify HTTP status code as diagnostic description
 */
function classifyProbeHttpStatus(status, body) {
  const code = status || 0;
  const detail = classifyProbeBody(body);
  if (code === 400) {
    return 'HTTP 400 Request format/model parameter error: ' + detail;
  }
  if (code === 401) {
    return 'HTTP 401 Authentication failed, API Key invalid or expired: ' + detail;
  }
  if (code === 403 || code === 404) {
    return 'HTTP ' + code + ' Model no permission, unavailable or does not exist: ' + detail;
  }
  if (code === 408 || code === 504) {
    return 'HTTP ' + code + ' Upstream timeout: ' + detail;
  }
  if (code === 429) {
    return 'HTTP 429 Quota/Rate limit/Concurrency limit: ' + detail;
  }
  if (code >= 500) {
    return 'HTTP ' + code + ' Upstream service error: ' + detail;
  }
  return 'HTTP ' + code + ': ' + detail;
}

/**
 * Identify SSE error events under HTTP 200
 */
function classifyProbeSseError(text) {
  if (!/event:\s*error|data:\s*\{[^\n]*(error|message)/i.test(text)) {
    return undefined;
  }
  const detail = classifyProbeBody(text);
  if (/auth|api.?key|unauthor|invalid.?key/i.test(detail)) {
    return 'HTTP 200 SSE Error: Authentication failed: ' + detail;
  }
  if (/permission|not.?found|model|access/i.test(detail)) {
    return 'HTTP 200 SSE Error: Model permission/Model does not exist: ' + detail;
  }
  if (/rate|quota|credit|limit|insufficient/i.test(detail)) {
    return 'HTTP 200 SSE Error: Quota/Rate limit: ' + detail;
  }
  return 'HTTP 200 SSE Error: ' + detail;
}

/**
 * Classify network layer errors
 */
function classifyProbeNetworkError(err) {
  const code = String(err.code || '').toUpperCase();
  const msg = err.message || String(err);
  if (['ENOTFOUND', 'EAI_AGAIN'].includes(code)) {
    return 'DNS resolution failed: ' + msg;
  }
  if (['ECONNREFUSED', 'ECONNRESET', 'EPIPE'].includes(code)) {
    return 'Connection failed/reset: ' + msg;
  }
  if (['ETIMEDOUT', 'ESOCKETTIMEDOUT'].includes(code)) {
    return 'Network connection timeout: ' + msg;
  }
  if (/certificate|tls|ssl|self signed|unable to verify/i.test(msg)) {
    return 'TLS/Certificate error: ' + msg;
  }
  if (code) {
    return code + ': ' + msg;
  }
  return msg;
}

/**
 * Remove -thinking suffix from model name
 */
function stripDiagnosticThinkingSuffix(model) {
  return String(model || '')
    .trim()
    .replace(/-thinking$/i, '');
}

/**
 * Determine if it is an OpenAI model for diagnostics
 */
function isDiagnosticOpenAIModel(model) {
  const base = stripDiagnosticThinkingSuffix(model);
  return DIAGNOSTIC_OPENAI_PREFIXES.some((p) => base.startsWith(p));
}

/**
 * Resolve diagnostic model route: map requested model to upstream model and provider
 */
function resolveDiagnosticModelRoute(requested, config) {
  const req = String(requested || '').trim();
  const defaultModel = String(config.DEFAULT_MODEL || '').trim();
  const mapped = DIAGNOSTIC_MODEL_MAP[req];
  const resolved =
    mapped === '__DEFAULT__'
      ? defaultModel
      : mapped || defaultModel || (req && !req.startsWith('MODEL_') ? req : '');
  const upstream = stripDiagnosticThinkingSuffix(resolved);
  const provider = upstream ? (isDiagnosticOpenAIModel(upstream) ? 'OpenAI' : 'Anthropic') : 'Unresolved';
  const serviceTier = req.endsWith('-priority') ? 'fast' : undefined;
  return {
    requested: req,
    resolved,
    upstream,
    provider,
    serviceTier,
    usesDefault: mapped === '__DEFAULT__' || (!mapped && !!defaultModel),
    thinking: /-thinking$/i.test(resolved),
  };
}

/**
 * Check final model routing (display resolution results for multiple representative models)
 */
function checkModelRoutingDiagnostic(config) {
  const defaultModel = String(config.DEFAULT_MODEL || '').trim();
  const candidates = Array.from(
    new Set(
      [
        defaultModel,
        'MODEL_CLAUDE_3_OPUS',
        'MODEL_CLAUDE_4_OPUS_BYOK',
        'MODEL_CLAUDE_4_OPUS_THINKING_BYOK',
        'claude-opus-4-8',
        'MODEL_SWE_1_5',
        'MODEL_CHAT',
        'MODEL_CLAUDE_SONNET_4',
        'MODEL_GPT_4O',
        'gpt-5-4-xhigh-priority',
      ].filter(Boolean)
    )
  );
  const routes = candidates.map((m) => resolveDiagnosticModelRoute(m, config));
  const summary = routes
    .map((r) => {
      const tags = [
        r.provider,
        r.serviceTier,
        r.thinking ? 'thinking' : '',
        r.usesDefault ? 'default' : '',
      ]
        .filter(Boolean)
        .join(', ');
      return r.requested + ' → ' + (r.upstream || 'Unresolved') + (tags ? ' (' + tags + ')' : '');
    })
    .join('；');
  return envCheckItem(
    'model-routing',
    'Final Model Routing',
    defaultModel ? 'ok' : 'warning',
    defaultModel ? 'DEFAULT_MODEL=' + defaultModel + '; ' + summary : 'DEFAULT_MODEL not set; ' + summary,
    false
  );
}

// PLACEHOLDER_ANALYSIS2

/**
 * Evaluate Inline/Fast first-packet timeout risk
 */
function checkInlineFastTimeoutRisk(config) {
  const model = String(config.DEFAULT_MODEL || '').trim();
  const base = model.replace(/-thinking$/i, '');
  const isOpenAI = /^(gpt-)/i.test(base) || /^MODEL_GPT/i.test(model);
  const effort = String(config.OPENAI_REASONING_EFFORT || '').trim();
  const maxTokens = Number.parseInt(String(config.MAX_TOKENS || '0'), 10);
  const risks = [];
  if (/opus/i.test(model)) {
    risks.push('Opus first packet is usually slower');
  }
  if (/-thinking$/i.test(model) || (isOpenAI && config.OPENAI_THINKING_ENABLED === 'true')) {
    risks.push('thinking will increase first packet wait');
  }
  if (isOpenAI && (effort === 'high' || effort === 'xhigh' || effort === 'max')) {
    risks.push('Reasoning effort ' + effort);
  }
  if (Number.isFinite(maxTokens) && maxTokens > 8192) {
    risks.push('MAX_TOKENS=' + maxTokens);
  }
  const timeout = Number.parseInt(String(config.COMPLETION_TIMEOUT_MS || '12000'), 10);
  if (Number.isFinite(timeout) && timeout < 10000) {
    risks.push('Completion timeout ' + timeout + 'ms is short');
  }
  if (!model) {
    risks.push('Default model not set');
  }
  const detail =
    risks.length > 0
      ? 'Inline/Fast first packet window is tight (current completion timeout approx ' +
        (Number.isFinite(timeout) ? timeout : 12000) +
        'ms); Risks: ' +
        risks.join(', ') +
        '. If empty returns are frequent, prioritize reducing model/Token' +
        (isOpenAI ? '/reasoning intensity' : '') +
        ' or switch to regular Chat.'
      : 'Current default model has no obvious slow first packet risk; Inline/Fast is still affected by upstream first packet latency.';
  return envCheckItem(
    'inline-fast-timeout',
    'Inline/Fast Timeout Risk',
    risks.length > 0 ? 'warning' : 'ok',
    detail,
    false
  );
}

/**
 * Sanitize keys/tokens in diagnostic text
 */
function sanitizeDiagnosticText(text) {
  return String(text || '')
    .replace(
      /((?:api[_-]?key|authorization|bearer|token|password|secret)[^\r\n:=]*[:=\s]+)([^\s"'&]+)/gi,
      '$1***'
    )
    .replace(/(sk-[A-Za-z0-9_-]{8})[A-Za-z0-9_-]+/g, '$1***');
}

/**
 * Sanitize environment configuration object (identify sensitive fields by key name)
 */
function sanitizeEnvConfig(config) {
  const out = {};
  for (const [k, v] of Object.entries(config)) {
    out[k] = /KEY|TOKEN|SECRET|PASSWORD/i.test(k) ? redactSecret(v) : v;
  }
  return out;
}

/**
 * Safely read JSON object file (returns undefined on failure/non-object)
 */
function readJsonObject(filePath) {
  if (!fs.existsSync(filePath)) {
    return undefined;
  }
  try {
    const raw = fs.readFileSync(filePath, 'utf-8').replace(/^\uFEFF/, '');
    const obj = JSON.parse(raw);
    return obj && typeof obj === 'object' ? obj : undefined;
  } catch {
    return undefined;
  }
}

module.exports = {
  DIAGNOSTIC_OPENAI_PREFIXES,
  DIAGNOSTIC_MODEL_MAP,
  classifyProbeBody,
  classifyProbeHttpStatus,
  classifyProbeSseError,
  classifyProbeNetworkError,
  stripDiagnosticThinkingSuffix,
  isDiagnosticOpenAIModel,
  resolveDiagnosticModelRoute,
  checkModelRoutingDiagnostic,
  checkInlineFastTimeoutRisk,
  sanitizeDiagnosticText,
  sanitizeEnvConfig,
  readJsonObject,
};


