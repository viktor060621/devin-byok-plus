# VS Code Extension Packaging Guide

This guide explains how to package Devin BYOK Plus into a VS Code extension installer (.vsix file).

## Quick Start

### Method 1: Using npm script (recommended)

```bash
npm run package
```

### Method 2: Using Shell script

```bash
./package.sh
```

### Method 3: Manual packaging

```bash
npx @vscode/vsce package --no-dependencies
```

## Pre-Packaging Checklist

Please ensure the following are correctly configured before packaging:

### 1. Required package.json Fields

- ✅ `name`: Unique extension identifier (lowercase, no spaces)
- ✅ `displayName`: Display name
- ✅ `description`: Extension description
- ✅ `version`: Version number (follows semantic versioning)
- ✅ `publisher`: Publisher ID
- ✅ `engines.vscode`: Minimum VS Code version requirement
- ✅ `license`: License type
- ✅ `repository`: Repository URL
- ✅ `icon`: Extension icon path

### 2. Required Files

- ✅ `package.json` - Extension manifest (`main` points to `./src/extension.js`)
- ✅ `src/extension.js` - Extension entry point
- ✅ `README.md` - Usage instructions
- ✅ `LICENSE.txt` - License file
- ✅ `CHANGELOG.md` - Changelog
- ✅ `resources/icons/icon.png` - Extension icon

### 3. .vscodeignore Configuration

Ensure unnecessary files are excluded to reduce package size:
- Dev tool configs (.vscode, .idea, .git)
- Test files and scripts
- node_modules (use `--no-dependencies` flag)
- Temporary files and logs

## Version Management

### Update Version Number

Edit the `version` field in `package.json`:

```json
{
  "version": "2.1.1"  // major.minor.patch
}
```

**Semantic Versioning Rules:**
- **Major**: Incompatible API changes
- **Minor**: Backward-compatible feature additions
- **Patch**: Backward-compatible bug fixes

### Update CHANGELOG.md

Before each release, record changes in `CHANGELOG.md`:

```markdown
## [2.1.2] - 2026-06-20

### Added
- New feature description

### Fixed
- Bug fix description
```

## Package Output

After successful packaging, the following will be generated in the `build/` directory:

```
build/devin-byok-plus-2.1.1.vsix
```

File naming format: `{name}-{version}.vsix`

## Installing the Packaged Extension

### Method 1: Install via VS Code GUI

1. Open VS Code
2. Open Extensions panel (`Ctrl+Shift+X` or `Cmd+Shift+X`)
3. Click the `...` menu in the top right
4. Select **Install from VSIX...**
5. Select the generated `.vsix` file

### Method 2: Install via Command Line

```bash
code --install-extension build/devin-byok-plus-2.1.1.vsix
```

### Method 3: Manual Installation

Drag the `.vsix` file from the `build/` directory into the VS Code window.

## Publishing to Marketplace (Optional)

### Prerequisites

1. Register a [Visual Studio Marketplace](https://marketplace.visualstudio.com/) account
2. Create a Publisher account
3. Generate a Personal Access Token (PAT)

### Publish Commands

```bash
# Log in before first publish
npx vsce login <publisher-name>

# Publish to marketplace
npm run vsce:publish

# Or manually specify version number
npx vsce publish patch  # 2.1.1 -> 2.1.2
npx vsce publish minor  # 2.1.1 -> 2.2.0
npx vsce publish major  # 2.1.1 -> 3.0.0
```

## FAQ

### Q: Error "Missing publisher name" during packaging

**A**: Ensure `package.json` has a `publisher` field.

### Q: Package size too large

**A**: Check if `.vscodeignore` is correctly configured, ensure the following are excluded:
- `node_modules/**`
- `test/**`
- `.git/**`
- Other development files

### Q: Extension cannot activate after installation

**A**: Check:
- Whether `engines.vscode` version is compatible with the target VS Code
- Whether `activationEvents` is correctly configured
- Whether `main` field points to the correct entry file

## Automation Script Details

### `scripts/package.js`

Node.js packaging script that performs the following steps:
1. Check if required files exist
2. Read version info
3. Clean old `.vsix` files
4. Run `vsce package` command
5. Verify packaging results
6. Show installation instructions

### `package.sh`

Bash wrapper script that calls the Node.js packaging script.

## Continuous Integration (CI/CD)

For automated packaging, use in GitHub Actions:

```yaml
- name: Package Extension
  run: npm run package

- name: Upload VSIX
  uses: actions/upload-artifact@v3
  with:
    name: vsix-package
    path: "*.vsix"
```

## Related Resources

- [VS Code Extension Development Docs](https://code.visualstudio.com/api)
- [vsce Tool Docs](https://github.com/microsoft/vscode-vsce)
- [Extension Publishing Guide](https://code.visualstudio.com/api/working-with-extensions/publishing-extension)
- [Semantic Versioning Spec](https://semver.org/)

## Technical Support

For issues, please submit an [Issue](https://github.com/jornlin/devin-byok-plus/issues).
