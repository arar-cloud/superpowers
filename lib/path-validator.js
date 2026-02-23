/**
 * Security: Path traversal prevention
 * Risk Level: HIGH - Closes directory traversal attack paths
 * 
 * Attack Vector Example:
 *   - Input: "../../etc/passwd"
 *   - Without fix: File operation succeeds outside intended directory
 *   - With fix: Error thrown, operation blocked
 */

const path = require('path');
const fs = require('fs');

// Safe base directories where file operations are allowed
const SAFE_BASES = {
  skills: path.resolve(__dirname, '../skills'),
  hooks: path.resolve(__dirname, '../hooks'),
  lib: path.resolve(__dirname, '../lib'),
  tests: path.resolve(__dirname, '../tests'),
  commands: path.resolve(__dirname, '../commands')
};

/**
 * Validates a file path is within allowed safe base directory
 * @param {string} filePath - The path to validate
 * @param {string} baseType - Type of base directory ('skills', 'hooks', etc.)
 * @returns {string} Normalized safe path
 * @throws {Error} If path traversal detected
 */
function validatePath(filePath, baseType = 'skills') {
  if (!baseType || !SAFE_BASES[baseType]) {
    throw new Error(`Invalid base type: ${baseType}`);
  }

  const baseDir = SAFE_BASES[baseType];
  
  // Normalize the path (resolves . and ..)
  const normalized = path.resolve(baseDir, filePath);
  
  // Ensure the resolved path starts with the safe base directory
  // This prevents ../../../etc/passwd attacks
  if (!normalized.startsWith(baseDir + path.sep) && normalized !== baseDir) {
    throw new Error(
      `Path traversal detected: "${filePath}" resolves outside safe directory ${baseDir}`
    );
  }
  
  return normalized;
}

/**
 * Safely read a file with path validation
 * @param {string} filePath - Path relative to base directory
 * @param {string} baseType - Safe base type
 * @returns {string} File contents
 */
function readFileSafe(filePath, baseType = 'skills') {
  const safePath = validatePath(filePath, baseType);
  return fs.readFileSync(safePath, 'utf8');
}

/**
 * Safely write a file with path validation
 * @param {string} filePath - Path relative to base directory
 * @param {string} content - File contents
 * @param {string} baseType - Safe base type
 */
function writeFileSafe(filePath, content, baseType = 'skills') {
  const safePath = validatePath(filePath, baseType);
  fs.writeFileSync(safePath, content, 'utf8');
}

module.exports = {
  validatePath,
  readFileSafe,
  writeFileSafe,
  SAFE_BASES
};
