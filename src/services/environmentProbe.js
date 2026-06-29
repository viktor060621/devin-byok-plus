'use strict';

/**
 * Environment Probe: Stateless I/O tools (process command line, port occupancy, product information, model stream probe)
 *
 * Extracted from sidebarProvider.js. None depend on the Provider instance state:
 * Functions requiring vscode are injected via parameters. Implementation is preserved verbatim to ensure behavior remains unchanged.
 */

const net = require('net');
const https = require('https');
const http = require('http');
const path = require('path');
const child_process_1 = require('child_process');
const { ensureGatewayUrl } = require('../utils/gatewayUrl');
const diagnostics = require('./diagnostics');

/**
 * Executes an external command and returns stdout text
 */
function execFileText(file, args, timeout) {
  return new Promise((resolve, reject) => {
    (0, child_process_1.execFile)(
      file,
      args,
      { timeout, windowsHide: true, maxBuffer: 1048576 },
      (err, stdout, stderr) => {
        if (err) {
          reject(new Error(stderr ? err.message + ': ' + stderr : err.message));
          return;
        }
        resolve(String(stdout || ''));
      }
    );
  });
}

/**
 * Detects if a port is free
 */
function isPortFree(port) {
  return new Promise((resolve) => {
    const server = net.createServer();
    server.once('error', () => resolve(false));
    server.once('listening', () => server.close(() => resolve(true)));
    server.listen(port, '127.0.0.1');
  });
}

/**
 * Reads process command lines related to Devin/Windsurf
 */
async function readWindsurfProcessCommandLines() {
  let out = '';
  if (process.platform === 'win32') {
    const ps =
      "$self=$PID; Get-CimInstance Win32_Process | Where-Object { $_.ProcessId -ne $self -and $_.CommandLine -match '(?i)(devin|windsurf|codeium|language_server)' } | ForEach-Object { $_.CommandLine }";
    try {
      out = await execFileText(
        'powershell.exe',
        ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-Command', ps],
        3500
      );
    } catch {
      out = await execFileText('wmic.exe', ['process', 'get', 'CommandLine'], 3500);
    }
  } else {
    out = await execFileText('ps', ['-ax', '-o', 'command='], 3500);
  }
  return out
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) =>
      /(devin|windsurf|codeium|language_server|devin-server|windsurf-server)/i.test(l)
    )
    .filter((l) => !/Get-CimInstance Win32_Process|wmic\.exe process get CommandLine/i.test(l));
}

/**
 * Reads product.json information for Windsurf/IDE
 * @param {object} vscode - Injected vscode module
 */
function readWindsurfProductInfo(vscode) {
  const appRoot = vscode.env.appRoot || '';
  if (!appRoot) {
    return {
      path: '',
      nameShort: vscode.env.appName || '',
      version: vscode.version || '',
      commit: '',
      quality: '',
    };
  }
  const candidates = [
    path.join(appRoot, 'product.json'),
    path.join(path.dirname(appRoot), 'product.json'),
    path.join(path.dirname(path.dirname(appRoot)), 'product.json'),
  ];
  const seen = new Set();
  for (const c of candidates) {
    const norm = path.normalize(c);
    if (seen.has(norm)) {
      continue;
    }
    seen.add(norm);
    const info = diagnostics.readJsonObject(norm);
    if (info) {
      return {
        path: norm,
        nameShort: String(info.nameShort || info.nameLong || ''),
        version: String(info.version || info.codeVersion || vscode.version || ''),
        commit: String(info.commit || ''),
        quality: String(info.quality || ''),
      };
    }
  }
  return {
    path: '',
    nameShort: vscode.env.appName || '',
    version: vscode.version || '',
    commit: '',
    quality: '',
  };
}

/**
 * Lists listening processes occupying the specified port
 */
async function getPortListeners(port) {
  if (!port) {
    return [];
  }
  try {
    if (process.platform === 'win32') {
      const ps =
        '$ids=Get-NetTCPConnection -LocalPort ' +
        port +
        ' -State Listen -ErrorAction SilentlyContinue | Select-Object -ExpandProperty OwningProcess -Unique; foreach ($ownerPid in $ids) { $proc=Get-CimInstance Win32_Process -Filter "ProcessId=$ownerPid"; if ($proc) { "$ownerPid $($proc.Name) $($proc.CommandLine)" } else { "$ownerPid" } }';
      const out = await execFileText(
        'powershell.exe',
        ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-Command', ps],
        3500
      );
      return out
        .split(/\r?\n/)
        .map((l) => diagnostics.sanitizeDiagnosticText(l.trim()))
        .filter(Boolean);
    }
    const out = await execFileText('lsof', ['-nP', '-iTCP:' + port, '-sTCP:LISTEN'], 3500);
    return out
      .split(/\r?\n/)
      .map((l) => diagnostics.sanitizeDiagnosticText(l.trim()))
      .filter(Boolean);
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    return ['Failed to read listening processes: ' + diagnostics.sanitizeDiagnosticText(msg)];
  }
}

/**
 * Performs a streaming probe to the upstream using the configured default model to determine if the first packet/link is normal
 */
async function probeConfiguredModelStream(config) {
  const requested = String(config.DEFAULT_MODEL || '').trim();
  const model = requested.replace(/-thinking$/i, '');
  const apiKey = config.ANTHROPIC_API_KEY || config.OPENAI_API_KEY || '';
  if (!model) {
    return { ok: false, model: requested || '--', detail: 'Default model not set' };
  }
  if (!apiKey) {
    return { ok: false, model, detail: 'API Key not configured' };
  }
  if (/^(gpt-|MODEL_GPT)/i.test(model)) {
    return {
      ok: false,
      model,
      detail: 'Current probe covers Claude/Opus streaming links first, please switch the default model before testing',
    };
  }
  const host = config.ANTHROPIC_API_HOST || '';
  const url = new URL(ensureGatewayUrl(host).replace(/\/+$/, ''));
  const isHttp = url.protocol === 'http:';
  const apiPath = config.ANTHROPIC_API_PATH || '/v1/messages';
  const payload = JSON.stringify({
    model,
    messages: [{ role: 'user', content: 'ping' }],
    stream: true,
    max_tokens: 1,
  });
  const startedAt = Date.now();
  return new Promise((resolve) => {
    let settled = false;
    let firstByteMs;
    let buf = '';
    let req;
    const finish = (ok, detail) => {
      if (settled) {
        return;
      }
      settled = true;
      req.destroy();
      resolve({ ok, model, detail });
    };
    const lib = isHttp ? http : https;
    req = lib.request(
      {
        hostname: url.hostname,
        port: url.port ? Number(url.port) : isHttp ? 80 : 443,
        path: apiPath,
        method: 'POST',
        timeout: 25000,
        rejectUnauthorized: !isHttp && (!url.port || url.port === '443'),
        headers: {
          'content-type': 'application/json',
          accept: 'text/event-stream',
          'anthropic-version': '2023-06-01',
          'x-api-key': apiKey,
          'content-length': Buffer.byteLength(payload),
        },
      },
      (res) => {
        res.setEncoding('utf8');
        res.on('data', (chunk) => {
          if (firstByteMs === undefined) {
            firstByteMs = Date.now() - startedAt;
          }
          buf += chunk;
          if (buf.length > 4000) {
            buf = buf.slice(-4000);
          }
          if (res.statusCode && res.statusCode !== 200) {
            return;
          }
          const sseErr = diagnostics.classifyProbeSseError(buf);
          if (sseErr) {
            finish(false, sseErr + '; first packet ' + firstByteMs + 'ms, total time ' + (Date.now() - startedAt) + 'ms');
            return;
          }
          if (/event:\s*message_stop|event:\s*content_block_delta|data:\s*\[DONE\]/i.test(buf)) {
            finish(true, 'HTTP 200, first packet ' + firstByteMs + 'ms, total time ' + (Date.now() - startedAt) + 'ms');
          }
        });
        res.on('end', () => {
          if (res.statusCode && res.statusCode !== 200) {
            finish(false, diagnostics.classifyProbeHttpStatus(res.statusCode, buf));
            return;
          }
          const sseErr = diagnostics.classifyProbeSseError(buf);
          if (sseErr) {
            finish(false, sseErr);
            return;
          }
          finish(
            firstByteMs !== undefined,
            firstByteMs !== undefined
              ? 'HTTP 200, first packet ' + firstByteMs + 'ms, stream ended'
              : 'HTTP 200, but no streaming data received, possibly converted to non-SSE response by gateway or no first packet from upstream'
          );
        });
      }
    );
    req.on('error', (e) => {
      if (!settled) {
        finish(false, diagnostics.classifyProbeNetworkError(e));
      }
    });
    req.on('timeout', () =>
      finish(
        false,
        'Request timed out, not completed within ' +
          (Date.now() - startedAt) +
          'ms; possibly slow upstream first packet, model queuing, or network link congestion'
      )
    );
    req.end(payload);
  });
}

module.exports = {
  execFileText,
  isPortFree,
  readWindsurfProcessCommandLines,
  readWindsurfProductInfo,
  getPortListeners,
  probeConfiguredModelStream,
};


