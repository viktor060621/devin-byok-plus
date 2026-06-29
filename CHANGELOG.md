# Changelog

All notable changes will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/).

## [2.1.1] - 2026-06-18

### Added
- **Tabbed UI redesign**: New 3-tab layout (Config Connection, Control Status, System Patches) with clearer information grouping
- **Keyboard shortcuts**: Cmd/Ctrl + 1/2/3 for quick tab switching, improving power user efficiency
- **Smart config badges**: Auto-detect configuration completeness; show warning badge when unconfigured, auto-hide when complete
- **Fade animations**: Smooth tab transition experience (0.2s ease-in-out)
- **Responsive optimization**: Full small-screen adaptation (≤400px), auto-adjusting font sizes, spacing, and badge dimensions
- **Visual enhancements**: Bottom colored active indicator bar, improved shadow effects, BYOK config block colored stripe borders
- HTML templates included in VSIX packaging, fixing missing templates after installation

### Changed
- **Provider modular split**: Split `sidebarProvider.js` into 5 independent service modules (`services/diagnostics`, `services/environmentProbe`, `services/modelFetcher`, `services/promptTemplates`, `services/thinkingEffort`), reducing Provider code by ~32%
- **View modularization**: Sidebar HTML split into `views/templates/partials/` (config-tab, control-tab, system-tab, tutorial), eliminating the monolithic single-file HTML
- **Visual unification**: Unified sidebar visual language, fixed input overflow, refactored prompts into collapsible cards, consistent collapse interactions
- Based on upstream v2.1.0 + v2.0.4, including config hot-reload fixes, model validation enhancements, and silent auto-save

### Technical
- Added `switchTab()` function for tab switching
- Added `updateTabBadges()` function for dynamic config status updates
- Added CSS keyframe animations and media queries (Tailwind CSS build)
- `src/` directory organized by function: `managers/`, `providers/`, `services/`, `utils/`, `views/`, `proxy/`
- 178 unit tests covering critical paths after Provider modularization

## [2.0.4] - 2026-06-16

### Fixed
- Fixed config hot-reload bug: resolved POST request timeout issues with pre-buffered request body support
- Enhanced default model validation: early interception of requests for unconfigured models, avoiding invalid API calls
- Fixed syntax error caused by smart quotes in frontend JavaScript

### Added
- Implemented silent auto-save: auto-saves after config changes (650ms debounce), improving user experience
- Added 7 unit tests covering config hot-reload and model validation critical paths
- Code quality improvement: extracted `authorizeConfigPost()` and `applyConfigPostBody()` functions for separation of concerns

### Changed
- Improved error messages: clearer configuration guidance (English version)
- Optimized config update flow: supports both pre-buffered and streaming request body handling
- Improved function exports: `requiresConfiguredDefaultModel()` now available for external testing

## [2.0.3] - 2026-06-13

### Fixed
- Fixed Anthropic SSE response stream handling, enhanced streaming stability
- Fixed Bedrock compatibility issues and config reload fallback mechanism
- Fixed Windows loopback connection and extension activation crash issues

### Changed
- Refactored proxy script architecture, improved code organization and maintainability
- Project officially renamed to **Devin BYOK Plus** (following Windsurf → Devin Desktop rebrand)
- Updated project attribution with clear fork relationship and acknowledgments

### Added
- Added request retry mechanism for improved network reliability
- Added circuit breaker mechanism to prevent cascade failures
- Improved error handling and graceful degradation strategies

## [2.0.2] - 2026-06-10

### Fixed
- Improved gateway compatibility
- Fixed MCP tool filtering issues
- Preserved user configuration during VSIX upgrades

## [2.0.1] - 2026-06-09

### Added
- Published de-obfuscated readable source code
- Updated project documentation

## [2.0.0] - 2026-06-08

### Added
- Dual BYOK slot support (BYOK #1 and BYOK #2)
- Multi-model routing (Claude / GPT / Gemini)
- Thinking effort control (adaptive / budget_tokens / reasoning.effort / thinking_level)
- Complete gateway capability detection and fallback mechanism
- OpenAI Responses API support with automatic fallback
- Gemini 3.x thinking_config support

### Changed
- Comprehensive proxy architecture refactor
- Optimized configuration management and runtime hot-reload

## [1.1.0] - 2026-06-07

### Changed
- Rebrand: Windsurf → Devin Desktop
- Project renamed to Devin BYOK Bridge
- Retained compatibility with legacy Windsurf installation paths

## [1.0.0] - 2026-06-06

### Added
- Initial release of Windsurf BYOK Bridge
- Basic BYOK proxy functionality
- Claude model support
- Local proxy server
- Patch system

---

**Historical versions** (forked from [ycx932436/devin-byok-bridge](https://github.com/ycx932436/devin-byok-bridge))

Thanks to the original author [@ycx932436](https://github.com/ycx932436) for the pioneering work!
