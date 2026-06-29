# Devin BYOK Plus

> **Unofficial community tool** — Not affiliated with or endorsed by Devin Desktop (formerly Windsurf), Codeium, or Cognition. Please read [DISCLAIMER.md](docs/DISCLAIMER.md), [SECURITY.md](docs/SECURITY.md), and [CONTRIBUTING.md](docs/CONTRIBUTING.md) before use.

Devin Desktop BYOK Enhanced — Multi-model routing, dual slots, thinking effort control. Use your own API keys to connect Claude / GPT / Gemini models.

> **Rename notice:** As of June 2026, Windsurf has been renamed to [Devin Desktop](https://devin.ai/desktop/). This project has been renamed to **Devin BYOK Plus** accordingly, while retaining compatibility with legacy Windsurf installation paths.

## Acknowledgments

**This project is forked from [ycx932436/devin-byok-bridge](https://github.com/ycx932436/devin-byok-bridge), with feature extensions and ongoing maintenance built upon the original author's excellent work.**

Sincere thanks to the original author [@ycx932436](https://github.com/ycx932436) for laying the solid foundation and pioneering the Devin Desktop BYOK local proxy. Enhancements in this repository include:

- Request retry and circuit breaker mechanisms
- Ongoing bug fixes and documentation improvements

**A heartfelt tribute to the original author — thank you for the open-source spirit!**

**Design philosophy:** Runs locally only (default `127.0.0.1`), proxy and configuration are self-managed by the user, **not intended for public internet or multi-user deployment**.

- Extension ID: `devin-byok-plus`
- Display name: Devin BYOK Plus
- Maintainer / Publisher: `jornlin`
- Version: 2.1.1
- Repository: https://github.com/jornlin/devin-byok-plus

## Installation

In Devin Desktop / VS Code:

1. `Ctrl+Shift+P` → **Extensions: Install Extension from Location...**
2. Clone or download this repository, select the repository root directory (`devin-byok-plus/`)

If you have a pre-built VSIX, you can also use **Install from VSIX...** (please use the VSIX built from this repository — **do not** commit a VSIX containing local configuration to Git).

## Quick Start

1. Click the **Devin BYOK Plus** icon on the left sidebar to open the control panel
2. For **BYOK #1** and **BYOK #2**, fill in Base URL (optional) and API Key, or click **Import Claude Config** / **Import GPT Config** to read `~/.claude` / `~/.codex` user configuration
3. Click **Load Models** for each slot and select a model; imported configs are auto-saved and will attempt to load models; Claude / GPT / Gemini will display their respective provider-specific thinking effort options
4. Click **One-Click Start**
5. Install patches in **Patch Management**, then **Reload Window**

> **💡 Auto-save tip**: Config fields (API Key, model, port, etc.) are automatically saved after input (650ms debounce) — no need to manually click "Save Config". Explicit save will still show a success notification.

## Dual BYOK Configuration

Both proxy slots are fully independent and can point to different gateways, different keys, and different models.

| Slot | Selection in Devin Desktop | Purpose |
|------|---------------------------|---------|
| **BYOK #1** | `Claude Opus 4 BYOK` | Primary proxy slot |
| **BYOK #2** | `Claude Opus 4 Thinking BYOK` | Secondary proxy slot (commonly used for thinking models) |

Whatever model you select in the sidebar, Devin Desktop will use that model (Claude or GPT) when routing through the corresponding slot.

## Thinking Effort

After switching models, the dropdown options **auto-update by provider** (labels also update):

| Provider | Label Example | Backend Mapping |
|----------|---------------|-----------------|
| **Claude** | `Claude · adaptive / budget_tokens` | adaptive + effort, or `budget_tokens` |
| **GPT** | `GPT · reasoning.effort` | `reasoning.effort` |
| **Gemini** | `Gemini 3.5 Flash · thinking_level` | `thinking_config.thinking_level` |

Each BYOK slot can be configured independently:

| Level | Value | Claude | GPT | Gemini (3.5 Flash standard) |
|-------|-------|--------|-----|-----------------------------|
| Default/Off | (empty) | No thinking | No reasoning | No override, API defaults to `medium` |
| Minimal | `minimal` | — | — | Lowest thinking / lowest latency |
| Low | `low` | budget 5k / adaptive | `reasoning.effort=low` | `thinking_level=low` |
| Medium | `medium` | budget 10k / adaptive | `reasoning.effort=medium` | `thinking_level=medium` (default) |
| High | `high` | budget 20k / adaptive | `reasoning.effort=high` | `thinking_level=high` |
| Extra High | `xhigh` | budget 32k / adaptive | `reasoning.effort=xhigh` | Maps to `high` |
| Max | `max` | adaptive `effort=max` | — | Maps to `high` |

Notes:

- **Claude new models** (e.g., `claude-opus-4-8`, `claude-opus-4-7`, `claude-opus-4-6`, `claude-sonnet-4-6`) use `thinking: { type: "adaptive" }` + `output_config.effort`
- **Claude legacy models** use `thinking: { type: "enabled", budget_tokens: N }`
- **GPT** defaults to OpenAI Responses API (`/v1/responses`) with `reasoning.effort` control; automatically falls back to `/v1/chat/completions` when gateway doesn't support it
- **Gemini 3.x** (based on **3.5 Flash**) uses `thinking_config.thinking_level` (`minimal` / `low` / `medium` / `high`), **do not** pass `thinking_budget` at the same time
- **Gemini Chat Completions fallback** will attempt to pass `thinking_config`; if the gateway doesn't support the extension field, it will further degrade to Chat Completions without thinking
- **Gemini 2.5** and older models still fall back to `thinking_budget` numeric mapping
- BYOK #2 defaults to **Medium** thinking when no effort level is selected
- **Bedrock / Claude thinking** — if multi-turn history contains thinking blocks without `signature`, the proxy will strip them by default to avoid `signature: Field required`; to preserve them, manually set `STRIP_UNSIGNED_THINKING=false`

## Model Routing

| Upstream Type | Detection Rules | API Path (default) |
|---------------|----------------|-------------------|
| Claude | `claude-*` / `MODEL_CLAUDE*` | `/v1/messages` |
| GPT | `gpt-*` / `MODEL_GPT*` | `/v1/responses`, falls back to `/v1/chat/completions` |
| Gemini | `gemini-*` / `MODEL_GOOGLE_GEMINI*` | `/v1/responses`, falls back to `/v1/chat/completions` (OpenAI-compatible) |

Chat requests read the corresponding slot's Host / Key / Model / Thinking Effort based on the BYOK slot selected in Devin Desktop.

If your gateway explicitly only supports legacy Chat Completions, you can set the OpenAI API Path to `/v1/chat/completions` in the sidebar **Advanced Routing** section to avoid probing `/v1/responses` first. The proxy caches short-term gateway capability fallback results to reduce repeated 500 errors.

## Directory Structure

```
devin-byok-plus/
├── package.json
├── src/
│   ├── extension.js           # Extension entry point
│   ├── managers/              # Proxy process / patch management
│   │   ├── proxyManager.js
│   │   ├── patchManager.js
│   │   ├── proxy-config.js
│   │   ├── proxy-paths.js
│   │   └── proxy-process.js
│   ├── providers/             # Sidebar WebView
│   │   ├── sidebarProvider.js
│   │   └── sidebar-utils.js
│   ├── services/              # Business services (Provider modular split)
│   │   ├── diagnostics.js
│   │   ├── environmentProbe.js
│   │   ├── externalConfigImporter.js  # Reads ~/.claude / ~/.codex
│   │   ├── modelFetcher.js
│   │   ├── promptTemplates.js
│   │   └── thinkingEffort.js
│   ├── utils/                 # Utility functions
│   │   ├── gatewayUrl.js      # Gateway URL protocol inference
│   │   ├── integrity.js       # Device ID / version
│   │   └── reloadWorkbench.js
│   ├── views/                 # View templates and styles
│   │   ├── sidebarHtml.js
│   │   ├── sidebarTemplate.js
│   │   ├── styles/sidebar.css # Tailwind CSS source
│   │   └── templates/         # HTML partials (config-tab, control-tab, system-tab, tutorial)
│   └── proxy/                 # Proxy service source (copied to proxy-scripts/src/ after build)
│       ├── hybrid-server.js   # Chat / search / embeddings (:3006)
│       ├── inference-proxy.js # Code completion (:3001)
│       ├── connect.js / proto.js / net-utils.js / ws-bridge.js / retry-utils.js
│       ├── prompts/system-prompt.md
│       └── handlers/
│           ├── byok-slots.js          # Dual BYOK slot routing
│           ├── models.js              # Runtime configuration
│           ├── chat.js                # Chat + thinking effort
│           ├── gateway-capability.js  # Gateway capability cache
│           ├── openai-request.js      # OpenAI path and fallback conversion
│           ├── completions.js         # Completions (BYOK #1 Anthropic)
│           ├── anthropic-stream.js / openai-stream.js
│           └── …                      # parse-request, embeddings, web-search, etc.
├── proxy-scripts/             # Proxy runtime directory
│   ├── package.json
│   ├── prompts/
│   └── src/                   # [Build artifact] Auto-copied from src/proxy/
├── resources/                 # Icons and static assets
├── test/                      # Unit tests
└── scripts/                   # Build / package / release scripts
```

## Environment Variables

Written by the extension to `proxy-scripts/.env` (this file is excluded by `.gitignore`). For manual configuration, refer to the template: [proxy-scripts/.env.example](proxy-scripts/.env.example).

### BYOK #1

```
BYOK1_ANTHROPIC_API_HOST=
BYOK1_ANTHROPIC_API_KEY=
BYOK1_OPENAI_API_HOST=
BYOK1_OPENAI_API_KEY=
BYOK1_MODEL=
BYOK1_THINKING_EFFORT=        # low | medium | high | xhigh | max
```

### BYOK #2

```
BYOK2_ANTHROPIC_API_HOST=
BYOK2_ANTHROPIC_API_KEY=
BYOK2_OPENAI_API_HOST=
BYOK2_OPENAI_API_KEY=
BYOK2_MODEL=
BYOK2_THINKING_EFFORT=
```

### Compatibility / Completion (mirrors BYOK #1)

```
ANTHROPIC_API_HOST=
ANTHROPIC_API_KEY=
OPENAI_API_HOST=
OPENAI_API_KEY=
DEFAULT_MODEL=
OPENAI_REASONING_EFFORT=      # Mirrors BYOK1_THINKING_EFFORT
OPENAI_THINKING_ENABLED=
```

### General

```
HYBRID_PORT=3006
INFERENCE_PORT=3001
MAX_TOKENS=16384
COMPLETION_TIMEOUT_MS=12000
SYSTEM_PROMPT_OVERRIDE=
SYSTEM_PROMPT_PATH=
PROXY_DEVICE_ID=              # Injected by extension into child process
PROXY_CLIENT_VERSION=
ADMIN_TOKEN=                  # Optional; when set, /api/config POST requires Bearer auth
```

Optional environment variables (manually add to `.env`):

- `OPENAI_ENABLE_REASONING=false` — Disable GPT reasoning
- `GATEWAY_CAPABILITY_TTL_MS=3600000` — Gateway capability cache TTL; used to remember whether a gateway prefers Chat Completions
- `STRIP_UNSIGNED_THINKING=false` — Preserve Claude thinking blocks without signature (stripped by default; recommended to keep default)
- `ALLOW_UNAUTH_CONFIG_POST=true` — Allow unauthenticated config changes from non-localhost (**not recommended**)
- `VOYAGE_API_KEY=` — Required when routing Embeddings through Voyage
- `PROXY_SESSION_SECRET=` — Optional; used for upstream request signing (see [SECURITY.md](docs/SECURITY.md))

## Known Limitations

- **Code completions** only route through the Anthropic channel using BYOK #1 mirror configuration; GPT completions are not yet supported
- **GPT** has no dedicated Devin BYOK entry — select a GPT model in a BYOK slot
- Gateway must support the corresponding API: Claude `/v1/messages`; GPT/Gemini prefer `/v1/responses`, falling back to `/v1/chat/completions` when unsupported
- Upstream API domains may still use `*.windsurf.com` / `*.codeium.com` during the transition period (see [Devin Desktop FAQ](https://docs.devin.ai/desktop/devin-desktop-faq))

## FAQ

**Patches stopped working**: After a Devin Desktop update, re-run "Install Patches" and "Reload Window".

**Port conflicts**: Change Hybrid/Inference ports, then restart the proxy.

**Startup failure**: Check Node.js, API Key, and sidebar logs.

**Model list fails to load**: Check your key, balance, and network; confirm gateway compatibility.

**Thinking has no effect**: Confirm thinking effort is not set to "Off"; Claude new models require gateway support for adaptive thinking.

**Bedrock reports `signature: Field required`**: Usually caused by unsigned thinking blocks in conversation history. The proxy strips unsigned thinking by default; if it still fails, start a new conversation or disable BYOK #2 thinking effort.

**GPT reports `convert_request_failed` / `not implemented`**: Usually the gateway doesn't support `/v1/responses`. The proxy will auto-fallback to `/v1/chat/completions`; if it still fails, manually set OpenAI API Path in Advanced Routing.

**Migrating from old versions**: The extension ID has changed from `windsurf-byok-bridge` / `devin-byok-bridge` to `devin-byok-plus`; local configuration will auto-migrate, patch backups prefer `.devin-bak` but remain compatible with `.windsurf-bak`.

## Open Source & Contributing

- Full legal statement in **[DISCLAIMER.md](docs/DISCLAIMER.md)** (patches, MITM, trademarks, liability limitations, etc.)
- Contributing guidelines and "files you should never commit" in **[CONTRIBUTING.md](docs/CONTRIBUTING.md)**

### Do Not Commit After Cloning / Forking

| Type | Example |
|------|---------|
| Local configuration | `proxy-scripts/.env` |
| MITM certificates | `proxy-scripts/certs/` |
| Packaged artifacts | `*.vsix` |
| Debug captures | `**/captures/**`, `proxy-scripts/debug/` |

## Legal Risks & Disclaimer

> **Please read this section in full before installing or using.** Full version in **[DISCLAIMER.md](docs/DISCLAIMER.md)**. This project is provided "as is" — authors and contributors bear no responsibility for any direct or indirect damages.

### Unofficial Project

- This is a **community open-source tool**, maintained by [`jornlin`](https://github.com/jornlin).
- **Not affiliated with, authorized by, or endorsed by Devin Desktop, Cognition, Codeium, Exafunction, or any of their affiliates.**
- Names like "Devin" and "Windsurf" are used **solely to indicate compatibility targets or historical names**, and do not represent official products or extensions.
- Report security issues via [GitHub Security Advisories](https://github.com/jornlin/devin-byok-plus/security/advisories) or [Issues](https://github.com/jornlin/devin-byok-plus/issues). See [SECURITY.md](docs/SECURITY.md) for details.

### Terms of Service & Compliance

- Using this tool may involve modifying the Devin Desktop client and redirecting API traffic, which **may violate Devin / Codeium user agreements or terms of service**.
- You should independently verify: whether your local laws, employer policies, and the usage policies of Devin and upstream model providers (Anthropic, OpenAI, Google, etc.) permit such usage.
- **Prohibited**: Using this tool to bypass paid subscriptions, abuse quotas, bulk scrape, or engage in any illegal activity.
- You are responsible for all API requests, costs, and content initiated through this tool.

### Patch Mechanism Risks

- "Install Patches" will **directly modify** Devin Desktop's built-in `extension.js` (and may update `product.json` checksums).
- Patches may break or conflict after IDE upgrades; improper operation may cause AI functionality issues.
- Back up original files before installation (the extension automatically creates `.devin-bak`, with `.windsurf-bak` fallback compatibility).
- After reverting patches, you typically need to reload or restart Devin Desktop.

### Local Proxy & MITM

- This tool starts local HTTP services (default `:3006` / `:3001`), forwarding Devin Desktop's AI requests to your configured API gateway.
- Optional **MITM mode** intercepts HTTPS connections to Codeium / Windsurf cloud domains; use only in **environments you own and control**.
- MITM certificates **must not** be committed to Git or shared publicly; `.gitignore` already excludes `proxy-scripts/certs/`.
- Enabling MITM on untrusted networks or shared machines may expose you to man-in-the-middle attack risks.

### Data & Privacy

- API Keys and `.env` configuration are **stored locally only**, managed by you.
- **Never** commit `.env`, API Keys, MITM private keys, or sensitive information from diagnostic reports to GitHub or paste them in public Issues.
- The diagnostic report feature sanitizes some fields but may still contain paths, ports, and process information; review before sharing.
- `PROXY_DEVICE_ID` is a locally generated device identifier for child process association and is **not** uploaded to external servers by this repository's code.
- The local proxy defaults to listening on `127.0.0.1`; **do not** expose Hybrid/Inference ports to the public internet or untrusted networks (see [SECURITY.md](docs/SECURITY.md)).

### Open Source License

- This project's code is released under the [MIT License](LICENSE.txt).
- Devin, Windsurf, Codeium, Cognition, and related trademarks belong to their respective owners; this repository does not grant any third-party trademark usage rights.

### Limitation of Liability

**To the maximum extent permitted by law**, authors and contributors shall not be liable for any damages arising from the use or inability to use this software (including but not limited to data loss, service interruption, API overage charges, IDE corruption, or account restrictions resulting from violation of third-party terms). By using this software, you acknowledge and accept the above risks.

For additional terms (design philosophy, trademarks & IP), see **[DISCLAIMER.md](docs/DISCLAIMER.md)**.

## 📦 Developer Packaging Guide

### Quick Package

```bash
# Using npm scripts
npm run package

# Or using the shell script
./package.sh
```

### Package Output

On success, a `devin-byok-plus-{version}.vsix` file will be generated.

### Installation Methods

1. **Via VS Code GUI**: Extensions panel → `...` in top right → Install from VSIX
2. **Via command line**: `code --install-extension devin-byok-plus-2.1.1.vsix`
3. **Drag and drop**: Drag the `.vsix` file directly into the VS Code window

For detailed packaging instructions, see [PACKAGING.md](./docs/PACKAGING.md).

## 👨‍💻 Developer Guide

### Project Structure

This project follows standard VS Code extension directory structure with code organized by functional modules.

For the complete directory structure, see the [Directory Structure](#directory-structure) section above.

### Environment Setup

```bash
# Clone the repository
git clone https://github.com/jornlin/devin-byok-plus.git
cd devin-byok-plus

# Install dependencies (pnpm recommended)
pnpm install
```

### Development Commands

```bash
# Build project (development mode, with sourcemap)
pnpm run build

# Build project (production mode, minified)
NODE_ENV=production pnpm run build

# Lint code
pnpm run lint

# Format code
pnpm run format

# Run tests
pnpm test

# Package extension
pnpm run package
```

### Build Process

`pnpm run build` (i.e., `node scripts/build.js`) executes the following steps in order:

1. **Compile Tailwind CSS**: `src/views/styles/sidebar.css` → `resources/webviews/dist/sidebar.css` (minified)
2. **Bundle extension**: esbuild bundles `src/extension.js` into `dist/extension.js` (CJS, `external: vscode`)
3. **Sync proxy runtime**: Copies `src/proxy/` to `proxy-scripts/src/` (the directory where the proxy actually runs in VSIX)

> Note: `package.json`'s `main` points to `./src/extension.js`; VSIX packaging preserves `src/**/*.js` (see `.vscodeignore`), and the extension runs directly from `src/` after installation; `dist/extension.js` is the esbuild artifact, useful for debugging and bundle size analysis.

`pnpm run package` (i.e., `node scripts/package.js`) first runs the build above, then calls `vsce package`, and finally moves the `.vsix` to the `build/` directory.

### Code Standards

- ESLint for code linting
- Prettier for code formatting
- Please ensure code passes lint checks before committing

### Contributing

PRs and Issues are welcome! See [docs/CONTRIBUTING.md](./docs/CONTRIBUTING.md) for detailed guidelines.

### CI/CD

The project is configured with GitHub Actions automation:

- **Code linting**: Auto-runs ESLint
- **Build testing**: Verifies successful builds
- **Unit tests**: Runs test suites
- **Auto-packaging**: Automatically generates VSIX on main branch pushes

## 🔗 LinuxDo Community

<div align="center">
  <a href="https://linux.do" target="_blank">
    <img src="https://cdn3.ldstatic.com/original/4X/c/c/d/ccd8c210609d498cbeb3d5201d4c259348447562.png" alt="LinuxDo" height="60">
  </a>
  <p>
    <a href="https://linux.do" target="_blank"><strong>LinuxDo Community</strong></a><br>
  </p>
    <p>@jorn_lin</p>
    <p>I'm actively involved in the LinuxDo community;</p>
    <p>The people here are friendly and welcoming;</p>
    <p>Everyone is welcome to join the LinuxDo family.</p>

</div>
