'use strict';

const THINKING_EFFORT_VALUES = ['', 'low', 'medium', 'high', 'xhigh', 'max'];
const GEMINI_THINKING_LEVELS = ['', 'minimal', 'low', 'medium', 'high'];

const PROVIDER_OPTIONS = {
  claude: [
    ['', 'Off · Thinking disabled'],
    ['low', 'Low · budget 5k / adaptive'],
    ['medium', 'Medium · Recommended balance'],
    ['high', 'High · Complex analysis/code'],
    ['xhigh', 'Extra High · Opus 4.7/4.8'],
    ['max', 'Max · Claude deepest thinking']
  ],
  gpt: [
    ['', 'Off · Reasoning disabled'],
    ['low', 'Low · reasoning.effort=low'],
    ['medium', 'Medium · reasoning.effort=medium'],
    ['high', 'High · reasoning.effort=high'],
    ['xhigh', 'Extra High · reasoning.effort=xhigh']
  ],
  gemini: [
    ['', 'Default · medium (API default, no override)'],
    ['minimal', 'Minimal · Lowest thinking / Lowest latency'],
    ['low', 'Low · Speed priority'],
    ['medium', 'Medium · Recommended balance'],
    ['high', 'High · Deepest reasoning']
  ]
};

function normalizeModelName(model) {
  return String(model || '').trim().toLowerCase().replace(/-thinking$/i, '');
}

function detectModelProvider(model) {
  const normalized = normalizeModelName(model);
  if (!normalized) {
    return null;
  }
  if (/^gemini-|^model_google_gemini|^models\/gemini-/.test(normalized)) {
    return 'gemini';
  }
  if (/^gpt-|^o[0-9][a-z0-9.-]*|^chatgpt-|^model_gpt/.test(normalized)) {
    return 'gpt';
  }
  if (/^claude-|^model_claude/.test(normalized)) {
    return 'claude';
  }
  return null;
}

function supportsThinkingIntensity(provider, model) {
  if (!provider) {
    return false;
  }
  const normalized = normalizeModelName(model);
  if (provider === 'claude' || provider === 'gpt') {
    return !!normalized;
  }
  if (provider === 'gemini') {
    return /gemini-/.test(normalized);
  }
  return false;
}

function getThinkingEffortOptions(provider) {
  return PROVIDER_OPTIONS[provider] || PROVIDER_OPTIONS.claude;
}

function sanitizeThinkingEffort(value) {
  const normalized = String(value ?? '').trim().toLowerCase();
  return THINKING_EFFORT_VALUES.includes(normalized) ? normalized : '';
}

function sanitizeGeminiThinkingEffort(value) {
  const normalized = String(value ?? '').trim().toLowerCase();
  const legacyMap = {
    xhigh: 'high',
    max: 'high'
  };
  const mapped = legacyMap[normalized] || normalized;
  return GEMINI_THINKING_LEVELS.includes(mapped) ? mapped : '';
}

function sanitizeEffortForProvider(provider, value) {
  if (provider === 'gemini') {
    return sanitizeGeminiThinkingEffort(value);
  }
  const normalized = String(value ?? '').trim().toLowerCase();
  const legacyMap = provider === 'gpt' ? { max: 'xhigh' } : {};
  const mapped = legacyMap[normalized] || normalized;
  const allowed = new Set(getThinkingEffortOptions(provider).map(([v]) => v));
  return allowed.has(mapped) ? mapped : '';
}

function buildThinkingEffortOptionsHtml(model, current) {
  const provider = detectModelProvider(model);
  const effort = sanitizeEffortForProvider(provider, current);
  const options = provider ? getThinkingEffortOptions(provider) : [['', 'Please select a model first']];
  return options.map(([value, label]) => {
    const selected = effort === value ? ' selected' : '';
    return `<option value="${value}"${selected}>${label}</option>`;
  }).join('');
}

function getThinkingIntensityHint(provider) {
  if (provider === 'gpt') {
    return 'GPT · reasoning.effort';
  }
  if (provider === 'gemini') {
    return 'Gemini 3.5 Flash · thinking_level';
  }
  if (provider === 'claude') {
    return 'Claude · adaptive / budget_tokens';
  }
  return 'Thinking Intensity';
}

module.exports = {
  THINKING_EFFORT_VALUES,
  GEMINI_THINKING_LEVELS,
  detectModelProvider,
  supportsThinkingIntensity,
  getThinkingEffortOptions,
  sanitizeThinkingEffort,
  sanitizeGeminiThinkingEffort,
  sanitizeEffortForProvider,
  buildThinkingEffortOptionsHtml,
  getThinkingIntensityHint
};
