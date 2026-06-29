# Contributing Guide

Thank you for your interest in **Devin BYOK Plus** (formerly Windsurf BYOK Bridge / Devin BYOK Bridge). This project is forked from [ycx932436/devin-byok-bridge](https://github.com/ycx932436/devin-byok-bridge), with feature extensions and ongoing maintenance built upon the original. This document explains how to safely participate in this repository **without covering source code implementation details**.

## Read Before You Start

- [DISCLAIMER.md](DISCLAIMER.md) — Legal risks and disclaimers
- [SECURITY.md](SECURITY.md) — Security policy and sensitive file list

## Design Philosophy

This project is **designed for local single-machine use only** (default `127.0.0.1`), built for **Devin Desktop** (renamed from Windsurf in June 2026), and compatible with legacy Windsurf installation paths for users who haven't upgraded. Please describe issues and PRs within this context.

## Content That Should Never Be Committed

The following content should **never** enter Git history:

| Path / Type | Description |
|-------------|-------------|
| `proxy-scripts/.env` | Contains API Keys and gateway configuration |
| `proxy-scripts/certs/` | MITM certificates and private keys |
| `*.vsix` | Packaged artifacts may embed local configuration |
| `**/captures/**` | Packet captures or debug captures |
| `proxy-scripts/debug/` | Local debug output |
| `_deob_test/` | Local test directory |

The repository already excludes these paths via `.gitignore`; please run `git status` for manual review before committing.

See environment variable template at [proxy-scripts/.env.example](proxy-scripts/.env.example).

## Source Code Notes

Core logic is published as readable JavaScript (MIT).

- For security reports, please describe **impact and reproduction steps**;
- Feature suggestions and documentation corrections are equally welcome.

## How to Contribute

### Documentation

- Fix errors or omissions in README, DISCLAIMER, SECURITY
- Add FAQ, installation instructions, Devin Desktop compatibility notes

### Issues

- Bugs: Include Devin Desktop / Windsurf version, operating system, reproduction steps, and expected behavior
- Feature suggestions: Describe use case and constraints
- **Do not** paste API Keys, `.env` files, MITM private keys, or full diagnostic reports in public Issues

### Pull Requests

1. Fork and create a branch from `main`
2. Keep changes focused in scope
3. Describe in the PR "what was tested / what wasn't tested"
4. Confirm no `.env`, certificates, VSIX, or other sensitive files are included

## Security Vulnerabilities

Please report privately via [GitHub Security Advisories](https://github.com/jornlin/devin-byok-plus/security/advisories/new) — do not disclose exploitation details publicly.

The following are generally **outside** this repository's scope (see SECURITY.md):

- Users committing their own `.env` to Git
- Exposing the proxy to the public internet in **unintended scenarios**
- Violations of Devin / Codeium Terms of Service themselves
- Defects in upstream model gateways

## License

Contributed documentation and code are licensed under the [MIT License](LICENSE.txt); submitting a PR indicates your agreement to this license.
