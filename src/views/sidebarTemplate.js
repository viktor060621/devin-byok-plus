/**
 * Sidebar WebView HTML template rendering (modular version)
 * Uses independent HTML template files to improve maintainability
 */

const { esc, formatUptime } = require('./sidebarHtml');
const thinkingEffort = require('../services/thinkingEffort');
const { renderSidebar } = require('./templates');

/**
 * Render sidebar HTML
 * @param {Object} ctx - Rendering context (contains all tmp variables)
 * @returns {string} Complete HTML string
 */
function renderSidebarHtml(ctx) {
  // Destructure common variables
  const {
    nonce, cspSource, scriptUri, cssUri,
    tmp02, tmp1, tmp2, tmp3, tmp4, tmp5, tmp6, tmp7, tmp8, tmp9, tmp10, tmp11, tmp12, tmp12a,
    tmp13, tmp14, tmp15, tmp16, tmp17, tmp18, tmp19, tmp20, tmp21, tmp22, tmp23, tmp24,
    tmp25, tmp26, tmp27, tmp28, tmp29, tmp30, tmp31, tmp32, tmp33, tmp34, tmp35, tmp36,
  } = ctx;

  // BYOK card collapse/status: #1 main slot is always expanded; #2 optional slot is collapsed when not configured
  const byok1Configured = !!(tmp25 || tmp26);
  const byok2Configured = !!(tmp28 || tmp29);
  const byok2Collapsed = !byok2Configured;

  // Prepare template data
  const templateData = {
    // CSP and resources
    nonce: tmp10,
    cspSource: tmp11,
    cssUri: cssUri,
    tailwindCssUri: tmp12a,
    scriptUri: tmp12,

    // Global status bar data
    statusDotClass: tmp02.running ? 'running' : 'stopped',
    statusText: tmp02.running ? 'Running' : 'Stopped',
    statusInfo: tmp02.running ? `
      <span class="status-info">
        Hybrid: <span class="status-value">${tmp02.hybridPort}</span>
      </span>
      <span class="status-info">
        Inference: <span class="status-value">${tmp02.inferencePort}</span>
      </span>
      <span class="status-info">
        Requests: <span class="status-value">${tmp02.requestCount}</span>
      </span>
      <span class="status-info">
        Uptime: <span class="status-value">${formatUptime(tmp02.uptime)}</span>
      </span>
    ` : '',
    statusBarButton: tmp02.running ? `
      <button type="button" class="btn btn-d"
              data-ws-action="stopProxy"
              style="min-height: 24px; padding: 4px 12px; font-size: 10px;">
        Stop
      </button>
    ` : `
      <button type="button" class="btn btn-p"
              data-ws-action="startProxy" data-ws-mode="both"
              style="min-height: 24px; padding: 4px 12px; font-size: 10px;">
        Start
      </button>
    `,

    // Hidden configuration fields
    sysPromptOverride: tmp9 ? 'true' : '',
    sysPromptPath: esc(tmp8),

    // BYOK #1 configuration data (escaping is handled here, getHtml passes raw values)
    byok1Host: esc(tmp25),
    byok1Key: esc(tmp26),
    byok1ModelOption: tmp27 ? `<option value="${esc(tmp27)}" selected>${esc(tmp27)}</option>` : '<option value="" disabled selected>Please load model first</option>',
    byok1ThinkingLabel: esc(thinkingEffort.getThinkingIntensityHint(thinkingEffort.detectModelProvider(tmp27))),
    byok1ThinkingOptions: thinkingEffort.buildThinkingEffortOptionsHtml(tmp27, tmp31),
    // BYOK #1 card status (main slot always expanded)
    byok1HeadCollapsed: '',
    byok1BodyHidden: '',
    byok1BadgeClass: byok1Configured ? 'badge-ok' : 'badge-warn',
    byok1BadgeText: byok1Configured ? 'Configured' : 'Not Configured',

    // BYOK #2 configuration data
    byok2Host: esc(tmp28),
    byok2Key: esc(tmp29),
    byok2ModelOption: tmp30 ? `<option value="${esc(tmp30)}" selected>${esc(tmp30)}</option>` : '<option value="" disabled selected>Please load model first</option>',
    byok2ThinkingLabel: esc(thinkingEffort.getThinkingIntensityHint(thinkingEffort.detectModelProvider(tmp30))),
    byok2ThinkingOptions: thinkingEffort.buildThinkingEffortOptionsHtml(tmp30, tmp32),
    // BYOK #2 card status (optional slot collapsed when not configured)
    byok2HeadCollapsed: byok2Collapsed ? 'collapsed' : '',
    byok2BodyHidden: byok2Collapsed ? 'hidden' : '',
    byok2BadgeClass: byok2Configured ? 'badge-ok' : 'badge-warn',
    byok2BadgeText: byok2Configured ? 'Configured' : 'Not Configured',

    // Prompt status
    promptStatus: tmp9 ? 'Enabled ' + esc(tmp8) : 'Not enabled · Using original Devin Desktop prompts',
    promptBadgeClass: tmp9 ? 'badge-ok' : 'badge-warn',
    promptBadgeText: tmp9 ? 'Enabled' : 'Not Enabled',

    // Advanced routing configuration
    anthropicPath: esc(tmp2.ANTHROPIC_API_PATH || '/v1/messages'),
    openaiPath: esc(tmp2.OPENAI_API_PATH || '/v1/responses'),
    maxTokens: esc(tmp2.MAX_TOKENS || '16384'),
    completionTimeout: esc(tmp2.COMPLETION_TIMEOUT_MS || '12000'),

    // Color variables
    textColor: tmp17,
    borderColor: tmp21,
    inputFgColor: tmp16,

    // Patch management data
    patchBadgeClass: tmp34,
    patchBadgeText: tmp35,
    patchApiUrl: esc(tmp3),
    patchInferenceUrl: esc(tmp4),
    patchPathDisplay: tmp6 ? '<b>Patch Path</b> ' + esc(tmp6) : '<b>Patch Path</b> Auto-detected; for non-default installations please click "Select Path"',

    // Flow visualization data
    flowStep1Class: (tmp26 || tmp29) ? 'completed' : 'active',
    flowStep1Icon: (tmp26 || tmp29) ? '✓' : '1',
    flowStep1LabelClass: (tmp26 || tmp29) ? 'completed' : 'active',

    flowDivider1Class: (tmp26 || tmp29) ? 'completed' : 'pending',

    flowStep2Class: tmp34 === 'badge-ok' ? 'completed' : (tmp26 || tmp29) ? 'active' : 'pending',
    flowStep2Icon: tmp34 === 'badge-ok' ? '✓' : '2',
    flowStep2LabelClass: tmp34 === 'badge-ok' ? 'completed' : (tmp26 || tmp29) ? 'active' : 'pending',

    flowDivider2Class: tmp34 === 'badge-ok' ? 'completed' : 'pending',

    flowStep3Class: tmp02.running ? 'completed' : tmp34 === 'badge-ok' ? 'active' : 'pending',
    flowStep3Icon: tmp02.running ? '✓' : '3',
    flowStep3LabelClass: tmp02.running ? 'completed' : tmp34 === 'badge-ok' ? 'active' : 'pending',

    flowHintText: !(tmp26 || tmp29) ? '💡 Please configure the API Key for BYOK #1 or #2 in the "⚙️ Connection Config" page first' :
      tmp34 !== 'badge-ok' ? '💡 Configuration complete! Please click "Install Patch" in the "🔧 System Patch" page' :
      !tmp02.running ? '💡 Patch is ready, click the "One-click Start" button below to begin' :
      '✅ All done! Proxy is running, you can now use BYOK models in Windsurf',

    // Control status data
    hybridPort: esc(String(tmp02.hybridPort)),
    inferencePort: esc(String(tmp02.inferencePort)),
    proxyControlButtons: tmp02.running ? '<button type="button" class="btn btn-d" data-ws-action="stopProxy">Stop Proxy</button>' : '<button type="button" class="btn btn-p" data-ws-action="startProxy" data-ws-mode="both">One-click Start</button>',
    autoStartChecked: tmp5 ? 'checked' : '',

    // Statistics data
    statPort: tmp02.hybridPort,
    statUptime: tmp02.running ? formatUptime(tmp02.uptime) : '--',
    statRequests: tmp02.requestCount,

    // Log content
    logContent: tmp36,
  };

  // Render using template loader
  return renderSidebar(templateData);
}

module.exports = { renderSidebarHtml };
