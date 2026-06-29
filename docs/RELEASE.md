# Release Process

This project uses a config file-driven automated release process.

## Quick Release

1. **Edit config file** `release.config.json`:

```json
{
  "version": "2.0.4",
  "changeType": "Fixed",
  "changes": [
    "Fix proxy server startup failure",
    "Optimize error handling logic"
  ],
  "autoPackage": true
}
```

2. **Run release script**:

```bash
npm run release
```

That's it! The script will automatically complete:
- Update version number in `package.json`
- Add change entries to `CHANGELOG.md`
- If `autoPackage: true`, automatically run packaging

## Configuration Guide

### `release.config.json` Fields

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `version` | string | ✓ | New version number, format `x.y.z` |
| `changeType` | string | ✓ | Change type, see table below |
| `changes` | string[] | ✓ | List of changes |
| `autoPackage` | boolean | ✗ | Whether to auto-package (default false) |

### Change Type (changeType)

| Value | Description | Use Case |
|-------|-------------|----------|
| `Added` | New features | Adding new capabilities |
| `Changed` | Changes | Modifying existing behavior |
| `Fixed` | Fixes | Bug fixes |
| `Deprecated` | Deprecation | Marking features for removal |
| `Removed` | Removal | Removing deprecated features |
| `Security` | Security | Security-related updates |

## Full Release Process

### 1. Prepare Release

Edit `release.config.json`:

```json
{
  "version": "2.1.0",
  "changeType": "Added",
  "changes": [
    "Support custom model configuration",
    "Add request retry mechanism",
    "Optimize proxy server performance"
  ],
  "autoPackage": true
}
```

### 2. Execute Release

```bash
npm run release
```

Example output:
```
🚀 Version Release Automation Script

✓ Updated package.json version: 2.0.3 → 2.1.0
✓ Updated CHANGELOG.md

📋 Release summary:
  Version: 2.0.3 → 2.1.0
  Type: Added
  Changes:
    - Support custom model configuration
    - Add request retry mechanism
    - Optimize proxy server performance

Starting packaging...
[Packaging process...]

✅ Version release complete!

Next steps:
  1. Test install: code --install-extension build/devin-byok-plus-2.1.0.vsix
  2. Commit code: git add . && git commit -m "chore: release v2.1.0"
  3. Create tag: git tag v2.1.0
  4. Push code: git push && git push --tags
```

### 3. Test Installation

```bash
code --install-extension build/devin-byok-plus-2.1.0.vsix
```

### 4. Commit and Push

```bash
git add .
git commit -m "chore: release v2.1.0"
git tag v2.1.0
git push && git push --tags
```

## Version Number Conventions

Follows [Semantic Versioning](https://semver.org/) conventions:

- **Major Version**: Incompatible API changes
- **Minor Version**: Backward-compatible functionality additions
- **Patch**: Backward-compatible bug fixes

Examples:
- `2.0.0` → `3.0.0`: Major refactoring, incompatible with old versions
- `2.0.0` → `2.1.0`: New features added, compatible with old versions
- `2.0.0` → `2.0.1`: Bug fixes, compatible with old versions

## Example Scenarios

### Bug Fix Release

```json
{
  "version": "2.0.4",
  "changeType": "Fixed",
  "changes": [
    "Fix proxy server unable to start",
    "Fix config file loading error"
  ],
  "autoPackage": true
}
```

### New Feature Release

```json
{
  "version": "2.1.0",
  "changeType": "Added",
  "changes": [
    "Add custom model configuration",
    "Support request interception and modification",
    "Add log export feature"
  ],
  "autoPackage": true
}
```

### Refactoring Release

```json
{
  "version": "2.2.0",
  "changeType": "Changed",
  "changes": [
    "Refactor proxy server architecture",
    "Optimize config loading logic",
    "Improve error handling mechanism"
  ],
  "autoPackage": true
}
```

### Security Update

```json
{
  "version": "2.0.5",
  "changeType": "Security",
  "changes": [
    "Fix XSS vulnerability",
    "Update dependencies to fix security issues"
  ],
  "autoPackage": true
}
```

## FAQ

### Q: What if I don't want auto-packaging?

A: Set `autoPackage` to `false` or remove the field:

```json
{
  "version": "2.0.4",
  "changeType": "Fixed",
  "changes": ["Fix issue"],
  "autoPackage": false
}
```

Then manually run `npm run package`.

### Q: How to add multiple change entries?

A: The `changes` field is an array, you can add multiple entries:

```json
{
  "changes": [
    "First change",
    "Second change",
    "Third change"
  ]
}
```

### Q: What if the config file format is wrong?

A: The script will auto-detect and report errors, fix according to the tips. Common errors:
- Version number format is wrong (must be `x.y.z`)
- `changeType` spelling error
- `changes` is not an array or is empty

### Q: Can I skip certain steps?

A: Currently the script automatically completes version number and CHANGELOG updates. The packaging step can be controlled via `autoPackage`. For more flexibility, you can manually execute each step.
