/**
 * Security: Configuration validation against schema
 * Risk Level: HIGH - Prevents configuration poisoning attacks
 * 
 * Attack Vector Example:
 *   - Malicious hooks.json with: {"evil-hook": "rm -rf /"}
 *   - Without fix: Configuration loaded without validation
 *   - With fix: Unknown properties rejected, injection prevented
 */

const fs = require('fs');
const path = require('path');

// Schema defining allowed hook configurations
const HOOKS_SCHEMA = {
  type: 'object',
  properties: {
    'session-start': {
      type: 'string',
      maxLength: 255,
      pattern: '^[a-zA-Z0-9._\\/-]+$',
      description: 'Path to session-start hook script'
    },
    'test-setup': {
      type: 'string',
      maxLength: 255,
      pattern: '^[a-zA-Z0-9._\\/-]+$',
      description: 'Path to test-setup hook script'
    }
  },
  additionalProperties: false,
  required: []
};

/**
 * Validates hooks configuration against schema
 * @param {object} config - Configuration object to validate
 * @returns {object} Validated config
 * @throws {Error} If validation fails
 */
function validateHooksConfig(config) {
  if (typeof config !== 'object' || config === null) {
    throw new Error('Hooks configuration must be an object');
  }

  const errors = [];

  // Check for unknown properties (additionalProperties: false)
  for (const key in config) {
    if (!HOOKS_SCHEMA.properties[key]) {
      errors.push(`Unknown hook property: "${key}"`);
    }
  }

  // Validate each property
  for (const key in HOOKS_SCHEMA.properties) {
    if (!(key in config)) {
      continue;
    }

    const value = config[key];
    const schema = HOOKS_SCHEMA.properties[key];

    // Type check
    if (typeof value !== schema.type) {
      errors.push(`Property "${key}" must be ${schema.type}, got ${typeof value}`);
      continue;
    }

    // Length check
    if (schema.maxLength && value.length > schema.maxLength) {
      errors.push(`Property "${key}" exceeds max length of ${schema.maxLength}`);
    }

    // Pattern check (regex)
    if (schema.pattern) {
      const regex = new RegExp(schema.pattern);
      if (!regex.test(value)) {
        errors.push(
          `Property "${key}" contains invalid characters. ` +
          `Only alphanumeric, dot, dash, underscore, and slash allowed.`
        );
      }
    }
  }

  if (errors.length > 0) {
    throw new Error(`Hooks configuration validation failed:\n  - ${errors.join('\n  - ')}`);
  }

  return config;
}

/**
 * Safely load and validate hooks.json
 * @param {string} filePath - Path to hooks.json
 * @returns {object} Validated configuration
 */
function loadHooksConfig(filePath) {
  try {
    const content = fs.readFileSync(filePath, 'utf8');
    const config = JSON.parse(content);
    return validateHooksConfig(config);
  } catch (err) {
    if (err instanceof SyntaxError) {
      throw new Error(`Invalid JSON in hooks.json: ${err.message}`);
    }
    throw err;
  }
}

module.exports = {
  validateHooksConfig,
  loadHooksConfig,
  HOOKS_SCHEMA
};
