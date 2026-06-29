# Disclaimer and Legal Notice

## Project Nature

**Devin BYOK Plus** (formerly Windsurf BYOK Bridge / Devin BYOK Bridge) is an **unofficial community tool** that has **no affiliation, authorization, or endorsement relationship** with Devin Desktop (formerly Windsurf), Codeium Inc., or Cognition.

## Design Scope & Intended Use

This tool is designed to run **only on the local machine** (default binding `127.0.0.1`). Proxy and configuration are managed by the user.

- **Not** designed for public network or multi-user deployment
- **Not** a commercial service, platform, or SaaS component
- Users should treat it as a personal development aid and comply with all applicable terms of service

## Trademarks & Intellectual Property

- **Devin Desktop**, **Windsurf**, **Codeium**, **Cognition** and their associated trademarks are the property of their respective owners
- **Anthropic**, **Claude**, **OpenAI**, **ChatGPT**, **Google**, **Gemini** and their associated trademarks are the property of their respective owners
- This repository does not grant any third-party trademark usage rights
- The project name "Devin BYOK Plus" is used solely for descriptive purposes

## Third-Party Service Terms

Using this tool may involve the following third-party services. Users are responsible for compliance with all relevant terms:

| Service | Terms of Service Link |
|---------|----------------------|
| Devin Desktop (formerly Windsurf) | [Codeium Terms](https://codeium.com/terms-of-service) |
| Anthropic (Claude) | [Usage Policy](https://www.anthropic.com/policies/usage-policy) |
| OpenAI | [Terms of Use](https://openai.com/policies/terms-of-use) |
| Google (Gemini) | [Terms of Service](https://ai.google.dev/gemini-api/terms) |

## BYOK Proxy Functionality

The BYOK proxy feature of this tool:

1. **Receives** requests from Devin Desktop
2. **Routes** to the user's self-configured API endpoints (Anthropic, OpenAI, Google, etc.)
3. **Returns** upstream responses to Devin Desktop

Important notes:

- Users must **provide their own API Keys** and ensure the keys are obtained through legitimate channels
- API usage fees are billed by the respective providers (Anthropic, OpenAI, Google, etc.) to the user's own account
- This tool does not store, forward, or share users' API Keys with any third party
- All API Keys and config are stored locally in the user's `.env` file

## Patch Mechanism

The "Install Patch" feature modifies the `extension.js` file in the local Devin Desktop (or legacy Windsurf) installation directory to redirect API requests to the local proxy. Users should be aware:

- This modification may **violate** Devin Desktop / Codeium terms of service
- After Devin Desktop updates, patches may **become invalid or cause conflicts**
- A `.devin-bak` backup is automatically created (compatible with legacy `.windsurf-bak`); manual verification of backup integrity is recommended
- The user is solely responsible for any consequences

## Disclaimer of Liability

This software is provided **"AS IS"**, without warranty of any kind, express or implied, including but not limited to the warranties of merchantability, fitness for a particular purpose, and non-infringement.

**To the maximum extent permitted by applicable law**, the authors and contributors **shall not be liable** for any damages arising from the use or inability to use this software, including but not limited to:

- Data loss or corruption
- Service interruption or unavailability
- API overcharges or unexpected billing
- IDE damage, corruption, or instability
- Account restrictions or bans resulting from violating third-party terms of service
- Network security incidents
- Any other direct, indirect, incidental, special, exemplary, or consequential damages

## User Responsibilities

By using this software, you agree that:

1. You will comply with all applicable laws and regulations
2. You will comply with all third-party service terms of service
3. You understand the technical risks of modifying IDE internal files
4. You are responsible for protecting your own API Keys and sensitive data
5. You will not use this tool for unauthorized access, circumventing paid subscriptions, abuse of quotas, bulk scraping, or any illegal purpose
6. You understand and accept all risks described in this document

## Open Source License

This project is licensed under the [MIT License](../LICENSE.txt). The MIT License only covers the code in this repository and does not change any of the above disclaimers or limitations.

## Contact

- Repository: [github.com/jornlin/devin-byok-plus](https://github.com/jornlin/devin-byok-plus)
- Issues: [github.com/jornlin/devin-byok-plus/issues](https://github.com/jornlin/devin-byok-plus/issues)

---

*Last updated: 2026-06-20*  
*This document may be updated at any time; the latest version shall prevail.*
