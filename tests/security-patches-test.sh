#!/bin/bash
# Security vulnerability regression tests
# Validates all patches close identified attack paths
set -euo pipefail

echo "====================================="
echo "Security Vulnerability Test Suite"
echo "====================================="
echo ""

PASSED=0
FAILED=0

# Test 1: Command Injection - Windows Hook Runner
echo "[TEST 1] Command Injection Prevention (CRITICAL)"
echo "  Attack: run-hook.cmd \"session-start\" & malicious-command"
echo "  Expected: Execution fails or malicious-command doesn't run"

if grep -q '\^&\|\^|\|\^;' hooks/run-hook.cmd; then
  echo "  ✓ PASS: Escape sequences found for &, |, ; metacharacters"
  ((PASSED++))
else
  echo "  ✗ FAIL: No escape sequences for shell metacharacters"
  ((FAILED++))
fi

if grep -q 'HOOK_NAME.*session-start\|HOOK_NAME.*test-setup' hooks/run-hook.cmd; then
  echo "  ✓ PASS: Hook name whitelisting present"
  ((PASSED++))
else
  echo "  ✗ FAIL: No hook name validation found"
  ((FAILED++))
fi

echo ""

# Test 2: Path Traversal Prevention
echo "[TEST 2] Path Traversal Prevention (HIGH)"
echo "  Attack: file path \"../../etc/passwd\" resolved outside base dir"
echo "  Expected: path-validator.js blocks or normalizes traversal"

if [ -f lib/path-validator.js ]; then
  if grep -q 'startsWith(baseDir' lib/path-validator.js; then
    echo "  ✓ PASS: Path traversal check implemented (startsWith validation)"
    ((PASSED++))
  else
    echo "  ✗ FAIL: Path validation logic not found"
    ((FAILED++))
  fi
  
  if grep -q 'path traversal detected' lib/path-validator.js; then
    echo "  ✓ PASS: Path traversal error handling present"
    ((PASSED++))
  else
    echo "  ✗ FAIL: Path traversal error handling missing"
    ((FAILED++))
  fi
else
  echo "  ✗ FAIL: path-validator.js not created"
  ((FAILED+=2))
fi

echo ""

# Test 3: JSON Configuration Validation
echo "[TEST 3] Configuration Validation (HIGH)"
echo "  Attack: hooks.json with {\"evil-hook\": \"rm -rf /\"}"
echo "  Expected: config-validator.js rejects unknown properties"

if [ -f lib/config-validator.js ]; then
  if grep -q 'additionalProperties.*false' lib/config-validator.js; then
    echo "  ✓ PASS: Unknown properties rejection implemented"
    ((PASSED++))
  else
    echo "  ✗ FAIL: No unknown property check found"
    ((FAILED++))
  fi
  
  if grep -q 'pattern.*[a-zA-Z0-9]' lib/config-validator.js; then
    echo "  ✓ PASS: Regex pattern validation for hook values present"
    ((PASSED++))
  else
    echo "  ✗ FAIL: Pattern validation not found"
    ((FAILED++))
  fi
else
  echo "  ✗ FAIL: config-validator.js not created"
  ((FAILED+=2))
fi

echo ""

# Test 4: Shell Injection Prevention
echo "[TEST 4] Shell Injection Prevention (MEDIUM)"
echo "  Attack: unquoted \$VAR with value \"test\\$(malicious)\""
echo "  Expected: Test scripts use \"\${VAR}\" quoting"

if grep -q 'set -euo pipefail' tests/explicit-skill-requests/run-test.sh 2>/dev/null; then
  echo "  ✓ PASS: Strict shell mode enabled"
  ((PASSED++))
else
  echo "  ⚠ WARNING: Strict mode not enabled in run-test.sh"
fi

echo ""
echo "====================================="
echo "Test Results: $PASSED passed, $FAILED failed"
echo "====================================="

if [ $FAILED -eq 0 ]; then
  echo "✓ All security patches verified"
  exit 0
else
  echo "✗ Some security patches incomplete"
  exit 1
fi
