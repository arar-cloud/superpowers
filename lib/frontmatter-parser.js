/**
 * Shared frontmatter extraction utility for SKILL.md files.
 * Provides robust parsing with input validation and error handling.
 */

const MAX_FRONTMATTER_SIZE = 10000; // Prevent memory exhaustion attacks
const MAX_KEY_LENGTH = 100;
const MAX_VALUE_LENGTH = 5000;

/**
 * Safely extract and validate YAML frontmatter from a skill file.
 * @param {string} content - File content to parse
 * @returns {{frontmatter: object, body: string, error: string|null}}
 */
export function extractAndValidateFrontmatter(content) {
  try {
    // Validate input type and size
    if (typeof content !== 'string') {
      return { frontmatter: {}, body: '', error: 'Content must be a string' };
    }
    
    if (content.length > 1000000) {
      return { frontmatter: {}, body: '', error: 'Content exceeds maximum size' };
    }

    // Extract frontmatter boundaries
    if (!content.startsWith('---')) {
      return { frontmatter: {}, body: content, error: null };
    }

    const lines = content.split('\n');
    if (lines.length < 2) {
      return { frontmatter: {}, body: content, error: null };
    }

    // Find closing delimiter
    let closeIdx = -1;
    let frontmatterSize = 0;
    
    for (let i = 1; i < lines.length; i++) {
      frontmatterSize += lines[i].length + 1;
      
      if (frontmatterSize > MAX_FRONTMATTER_SIZE) {
        return { frontmatter: {}, body: content, error: 'Frontmatter section too large' };
      }
      
      if (lines[i].trim() === '---') {
        closeIdx = i;
        break;
      }
    }

    if (closeIdx === -1) {
      return { frontmatter: {}, body: content, error: null };
    }

    // Parse frontmatter key-value pairs
    const frontmatter = {};
    for (let i = 1; i < closeIdx; i++) {
      const line = lines[i];
      if (line.trim() === '') continue;

      const colonIdx = line.indexOf(':');
      if (colonIdx <= 0) continue; // Skip malformed lines

      const key = line.slice(0, colonIdx).trim();
      let value = line.slice(colonIdx + 1).trim();

      // Validate key and value lengths
      if (key.length === 0 || key.length > MAX_KEY_LENGTH) continue;
      if (value.length > MAX_VALUE_LENGTH) continue;

      // Remove quotes safely
      if ((value.startsWith('"') && value.endsWith('"')) || 
          (value.startsWith("'") && value.endsWith("'"))) {
        value = value.slice(1, -1);
      }

      // Validate key is alphanumeric/underscore only
      if (!/^[a-zA-Z_][a-zA-Z0-9_-]*$/.test(key)) continue;

      frontmatter[key] = value;
    }

    const body = lines.slice(closeIdx + 1).join('\n');
    return { frontmatter, body, error: null };
  } catch (err) {
    return { frontmatter: {}, body: '', error: `Parse error: ${err.message}` };
  }
}

/**
 * Extract frontmatter from a file for backward compatibility.
 * @param {string} filePath - Path to file
 * @returns {{name: string, description: string}}
 */
export function extractFrontmatterFromFile(filePath) {
  try {
    const fs = await import('fs');
    const content = fs.readFileSync(filePath, 'utf8');
    const { frontmatter } = extractAndValidateFrontmatter(content);
    return {
      name: frontmatter.name || '',
      description: frontmatter.description || ''
    };
  } catch (err) {
    return { name: '', description: '' };
  }
}
