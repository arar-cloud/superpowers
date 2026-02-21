# Security Policy for Superpowers Plugin

## Overview

This document outlines security considerations, identified vulnerabilities, and mitigation strategies for the Superpowers plugin system.

## Identified Issues & Mitigations

### 1. Input Validation in Frontmatter Parsing

**Issue**: Duplicate frontmatter parsing logic in `lib/skills-core.js` and `.opencode/plugins/superpowers.js` lacked input validation, making them vulnerable to:
- Memory exhaustion attacks with oversized frontmatter sections
- ReDoS (Regular Expression Denial of Service) attacks
- Injection of malicious key-value pairs

**Mitigation**:
- Centralized parsing in `lib/frontmatter-parser.js` with:
  - Size limits (10KB max frontmatter, 5KB max values)
  - Key validation (alphanumeric + underscore only)
  - Safe quote removal
  - Comprehensive error handling

### 2. Shell Script Injection

**Issue**: `hooks/session-start` used command substitution without validating plugin paths, risking:
- Path traversal attacks
- Command injection via PLUGIN_ROOT variable

**Mitigation**:
- Added path validation checks
- Verify paths are absolute
- Check for suspicious characters (spaces, semicolons)
- Fail gracefully on invalid paths

### 3. Regex Denial of Service (ReDoS)

**Issue**: `skills/writing-skills/render-graphs.js` executed regex patterns in loops without:
- Input size validation
- Result count limits
- Pre-compiled regex patterns

**Mitigation**:
- Pre-compile regex patterns for efficiency
- Add input size limits (10MB max)
- Limit block extraction to 1000 blocks max
- Skip oversized dot blocks (100KB limit)

### 4. Synchronous File Operations

**Issue**: No error handling around `fs.readFileSync`/`fs.writeFileSync` operations could cause:
- Unhandled crashes on permission errors
- Information disclosure via stack traces

**Mitigation**:
- Added accessibility checks before operations
- Comprehensive try-catch blocks
- Safe error logging

### 5. Code Duplication

**Issue**: Frontmatter parsing duplicated across modules risked:
- Inconsistent security handling
- Maintenance burden
- Unintended behavior differences

**Mitigation**:
- Centralized shared module: `lib/frontmatter-parser.js`
- Single source of truth for validation
- Easy to audit and maintain

## Best Practices

### For Plugin Developers

1. **Validate all SKILL.md files** before loading
2. **Use the provided `frontmatter-parser.js`** for consistent validation
3. **Sanitize file paths** before file operations
4. **Add input size limits** for processing untrusted content
5. **Use try-catch** around file system operations

### For Contributors

1. Review this SECURITY.md before adding new functionality
2. Use the shared frontmatter parser when parsing SKILL.md
3. Add input validation for all user-influenced data
4. Test with malformed/oversized skill files
5. Avoid shell command construction; use path validation instead

## Reporting Security Issues

If you discover a security vulnerability, please email security@example.com with:
- Description of the vulnerability
- Steps to reproduce
- Potential impact
- Suggested fix (optional)

**Please do not disclose security issues publicly before a fix is available.**

## Testing Security Fixes

Run the test suite to verify security improvements:

```bash
# Test frontmatter parsing with malformed input
node tests/test-frontmatter-security.js

# Test shell script path validation
bash tests/test-session-start-security.sh

# Test render-graphs with oversized input
node tests/test-regex-security.js
```

## Version History

- **v1.1.0** - Security hardening: centralized frontmatter parsing, shell script validation, ReDoS prevention
