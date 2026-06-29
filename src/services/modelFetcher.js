'use strict';

/**
 * Model fetching and normalization
 *
 * Extracted from sidebarProvider.js. Except for fetchModelsFromGateway which requires proxyManager injection,
 * the rest are pure functions. Implementation is preserved verbatim to ensure behavior remains unchanged.
 */

const https = require('https');
const http = require('http');
const { ensureGatewayUrl, stripProtoServer } = require('../utils/gatewayUrl');

/**
 * Normalizes the upstream model response into a { providers: { anthropic, openai } } structure
 */
function normalizeModelsResponse(resp) {
  if (resp?.data && Array.isArray(resp.data)) {
    const mapped = resp.data.map((m) => ({
      id: m.id,
      provider: /claude|anthropic/i.test(m.id) ? 'anthropic' : 'openai',
    }));
    return {
      providers: {
        anthropic: { models: mapped.filter((m) => m.provider === 'anthropic') },
        openai: { models: mapped.filter((m) => m.provider === 'openai') },
      },
    };
  }
  if (resp?.providers) {
    return resp;
  }
  throw new Error('Unknown model list format');
}

/**
 * Derives the /models list URL from the Base URL
 */
function getModelListUrl(baseUrl) {
  const s = String(baseUrl || '').trim();
  if (!s) {
    throw new Error('Please fill in the Base URL first');
  }
  const u = new URL(ensureGatewayUrl(s));
  const p = u.pathname.replace(/\/+$/, '');
  if (/\/models$/i.test(p)) {
    u.pathname = p;
  } else {
    u.pathname = (p.replace(/\/(messages|responses)$/i, '') || '/v1') + '/models';
  }
  u.search = '';
  return u.toString();
}

/**
 * Normalizes the Base URL for each BYOK slot: extracts the host, and derives the API path when the path is non-default
 */
function normalizeProviderBaseUrl(config) {
  const out = { ...config };
  for (const prefix of ['', 'BYOK1_', 'BYOK2_']) {
    for (const hostKey of ['ANTHROPIC_API_HOST', 'OPENAI_API_HOST']) {
      const raw = String(out[prefix + hostKey] || '').trim();
      if (!raw) {
        continue;
      }
      const withProto = /^https?:\/\//i.test(raw) ? raw : 'https://' + raw;
      let parsed;
      try {
        parsed = new URL(withProto);
      } catch {
        out[prefix + hostKey] = stripProtoServer(raw);
        continue;
      }
      const p = parsed.pathname.replace(/\/+$/, '');
      out[prefix + hostKey] = parsed.host;
      if (p && p !== '/') {
        const pathKey =
          prefix + (hostKey === 'ANTHROPIC_API_HOST' ? 'ANTHROPIC_API_PATH' : 'OPENAI_API_PATH');
        if (!out[pathKey] || out[pathKey] === '/v1/messages' || out[pathKey] === '/v1/responses') {
          const suffix = hostKey === 'ANTHROPIC_API_HOST' ? '/messages' : '/responses';
          let base = p.replace(/\/models$/i, '');
          if (/\/(messages|responses)$/i.test(base)) {
            base = base.replace(/\/(messages|responses)$/i, '');
          }
          out[pathKey] = (base || '/v1') + suffix;
        }
      }
    }
  }
  return out;
}

function resolveModelFetchCredentials(apiKey, baseUrl) {
  return { apiKey: String(apiKey || '').trim(), baseUrl: String(baseUrl || '').trim() };
}

function isSslProtocolMismatch(err) {
  const msg = err instanceof Error ? err.message : String(err || '');
  return /EPROTO|WRONG_VERSION_NUMBER|SSL routines/i.test(msg);
}

function toggleGatewayProtocol(url) {
  const u = new URL(url);
  if (u.protocol === 'https:') {
    u.protocol = 'http:';
    return u.toString();
  }
  if (u.protocol === 'http:') {
    u.protocol = 'https:';
    return u.toString();
  }
  return url;
}

function flattenModelIds(resp) {
  const providers = resp?.providers || {};
  const all = [
    ...(Array.isArray(providers.anthropic?.models) ? providers.anthropic.models : []),
    ...(Array.isArray(providers.openai?.models) ? providers.openai.models : []),
    ...(Array.isArray(resp?.data) ? resp.data : []),
    ...(Array.isArray(resp?.models) ? resp.models : []),
  ];
  const ids = all.map((m) => String(m?.id || m?.name || m || '').trim()).filter(Boolean);
  return Array.from(new Set(ids));
}

function modelIdMatches(ids, target) {
  const t = String(target || '')
    .trim()
    .replace(/-thinking$/i, '');
  if (!t) {
    return true;
  }
  return ids.some((id) => id === t || id.replace(/-thinking$/i, '') === t);
}

function formatModelFetchError(err) {
  const msg = err instanceof Error ? err.message : String(err || '');
  if (/EPROTO|WRONG_VERSION_NUMBER|SSL routines/i.test(msg)) {
    return 'Failed to load models: HTTP/HTTPS protocol mismatch for Base URL. Please use http:// for local or non-443 port gateways, and https:// for public APIs.';
  }
  if (/convert_request_failed|not implemented|new_api_error|responses api/i.test(msg)) {
    return 'Failed to load models: The current gateway may not support the OpenAI Responses API; if using a GPT gateway, try /v1/chat/completions in advanced routing.';
  }
  if (/signature.*field required|field required.*signature|ValidationException/i.test(msg)) {
    return 'Failed to load models: Upstream Bedrock/Anthropic thinking history is missing signature; please start a new conversation or turn off thinking intensity and try again.';
  }
  if (/HTTP\s*403/i.test(msg) || /not assigned to any group|permission_error|group|permission/i.test(msg)) {
    return 'Failed to load models: API Key does not have model permissions or service denied access, please check Base URL and API Key.';
  }
  if (/HTTP\s*401/i.test(msg) || /invalid.*key|unauthorized|authentication/i.test(msg)) {
    return 'Failed to load models: API Key is invalid or expired, please check Base URL and API Key.';
  }
  return msg || 'Failed to load models, please check API Key, Base URL, and network connection';
}

/**
 * Initiates a GET request to fetch the model list and normalizes the result
 */
function httpGetModels(url, apiKey, timeout = 5000) {
  return new Promise((resolve, reject) => {
    const u = new URL(url);
    const lib = u.protocol === 'http:' ? http : https;
    const headers = {};
    if (apiKey) {
      headers['x-api-key'] = apiKey;
      headers.authorization = 'Bearer ' + apiKey;
    }
    const req = lib.request(
      {
        hostname: u.hostname,
        port: u.port ? Number(u.port) : u.protocol === 'http:' ? 80 : 443,
        path: '' + u.pathname + u.search,
        method: 'GET',
        timeout,
        agent: u.hostname === '127.0.0.1' || u.hostname === 'localhost' ? undefined : false,
        headers,
      },
      (res) => {
        let body = '';
        res.setEncoding('utf8');
        res.on('data', (chunk) => (body += chunk));
        res.on('end', () => {
          if (res.statusCode !== 200) {
            reject(new Error('HTTP ' + res.statusCode + ': ' + body.slice(0, 200)));
            return;
          }
          try {
            resolve(normalizeModelsResponse(JSON.parse(body)));
          } catch (e) {
            reject(new Error('JSON parsing failed: ' + e.message));
          }
        });
      }
    );
    req.on('error', (e) => reject(e));
    req.on('timeout', () => {
      req.destroy();
      reject(new Error('Request timeout'));
    });
    req.end();
  });
}

/**
 * Fetch models: prioritize using Base URL + API Key; otherwise fall back to the running local proxy.
 * @param {string} apiKey
 * @param {string} baseUrl
 * @param {object} proxyManager - injected dependency (getStatus())
 */
async function fetchModelsFromGateway(apiKey, baseUrl, proxyManager) {
  const base = String(baseUrl || '').trim();
  if (base) {
    const url = getModelListUrl(base);
    try {
      return await httpGetModels(url, apiKey, 8000);
    } catch (err) {
      if (isSslProtocolMismatch(err)) {
        const toggled = toggleGatewayProtocol(url);
        if (toggled !== url) {
          return await httpGetModels(toggled, apiKey, 8000);
        }
      }
      throw err;
    }
  }
  const status = proxyManager.getStatus();
  if (status.running) {
    try {
      return await httpGetModels(
        'http://127.0.0.1:' + status.hybridPort + '/api/models',
        undefined,
        3000
      );
    } catch {}
  }
  throw new Error('Please fill in the Base URL and API Key first, or start the proxy before loading models');
}

module.exports = {
  normalizeModelsResponse,
  getModelListUrl,
  normalizeProviderBaseUrl,
  resolveModelFetchCredentials,
  isSslProtocolMismatch,
  toggleGatewayProtocol,
  flattenModelIds,
  modelIdMatches,
  formatModelFetchError,
  httpGetModels,
  fetchModelsFromGateway,
};


