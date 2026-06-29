# Security Policy

## Design Scope

This tool is **designed for local single-machine use with default `127.0.0.1` binding**, targeting **Devin Desktop** (formerly Windsurf). Under this intended usage:

- API Keys and `.env` are managed by the user on the local machine;
- Config and proxy interfaces are for local processes, **not** delivered as public-facing services.

If users expose ports to the public network, modify `BIND_HOST`, or enable non-localhost access, the related risks are **not within** this project's default security model. Full legal notice in [DISCLAIMER.md](DISCLAIMER.md).

## Supported Versions

| Version | Supported |
|---------|-----------|
| 2.1.x   | ✅        |
| 2.0.x   | ⚠️ Recommend upgrading to 2.1.x |
| 1.x.x   | ❌ No longer maintained |

Only the latest released version receives security fixes. This project does not yet have a fixed release cadence; please use the latest code from the `main` branch.

## Reporting a Vulnerability

**Do not paste API Keys, `.env` contents, MITM private keys, or full diagnostic reports in public Issues.**

Recommended methods (by priority):

1. [GitHub Security Advisories — Private vulnerability report](https://github.com/jornlin/devin-byok-plus/security/advisories/new)
2. If unable to use Advisory, open an Issue and **only describe reproduction steps and impact**; logs in attachments must be redacted first

We will confirm receipt within a reasonable time. Since this project is community-maintained with no SLA, fix timelines depend on severity and maintainer availability.

## Out of Scope

The following are typically **not considered** security vulnerabilities of this repository and should not be reported as CVE:

- User-configured API Key leaks (e.g., committing `.env` to Git)
- Unauthorized access from exposing `:3006` / `:3001` in scenarios **contrary to the local single-machine design** (e.g., binding to public network, port forwarding)
- Violating Devin Desktop / Codeium terms of service or using patches to modify the client itself (see [DISCLAIMER.md](DISCLAIMER.md))
- Defects in upstream model gateways (Anthropic, OpenAI, Google, etc.)

## User Security Guidelines

### API Key & Config Files

- `proxy-scripts/.env` contains sensitive info, **must not** be committed to Git (excluded in `.gitignore`)
- Keys entered in the sidebar will be written to the above `.env`; use caution in shared or multi-user environments

### Local Proxy Ports

- Default binding `127.0.0.1` (`HYBRID_PORT=3006`, `INFERENCE_PORT=3001`)
- **Do not** forward ports to public network or `0.0.0.0` unless you clearly understand the risks and have configured protections
- If you must access the config interface from non-localhost, set `ADMIN_TOKEN` and **do not** enable `ALLOW_UNAUTH_CONFIG_POST=true`

### MITM Certificates

- Optional MITM mode requires certificates and private keys under `proxy-scripts/certs/`
- Certificate directory is excluded in `.gitignore`; **never** upload private keys or share with others
- Only use MITM in trusted local environments

### Patches & Devin Desktop Files

- "Install Patch" modifies `extension.js` in the Devin Desktop (or legacy Windsurf) installation directory and creates `.devin-bak` backup (compatible with `.windsurf-bak`)
- Please confirm backup integrity before reverting patches; re-evaluate patch compatibility after major IDE version upgrades

### Diagnostic Reports

- The sidebar "Maintenance Tools" can export diagnostic reports, with partial redaction of keys and other fields
- Reports may still contain local paths, ports, and process command lines; please review manually before sharing publicly

## Sensitive Files Checklist

The following should **never** appear in Git repositories or public Issues:

| File / Content | Description |
|----------------|-------------|
| `proxy-scripts/.env` | API Key, Host config |
| `proxy-scripts/certs/*.pem` | MITM certificates and private keys |
| `*.vsix` (with embedded `.env`) | Build artifacts may contain local config |
| Full diagnostic reports | May contain paths and process info |
| `_deob_test/` | Local test directory, do not commit |

Environment variable template (safe to commit): [proxy-scripts/.env.example](proxy-scripts/.env.example)

## Security-Related Environment Variables

| Variable | Purpose | Recommendation |
|----------|---------|----------------|
| `ADMIN_TOKEN` | Protect `/api/config` POST | Recommended for non-localhost scenarios |
| `ALLOW_UNAUTH_CONFIG_POST` | Allow unauthenticated config changes | Keep unset (default false) |
| `PROXY_SESSION_SECRET` | Optional upstream request HMAC signing | If set, use a random long string, do not commit |
| `PROXY_DEVICE_ID` | Local device identifier, injected by extension into subprocess | Not a secret; not uploaded to cloud |

## Disclosure Policy

- After confirming a vulnerability, we will disclose in Release / Issue when a fix is available (without exploit details)
- Thank you for responsible disclosure; whether to credit is decided by the reporter
