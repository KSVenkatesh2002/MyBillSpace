/**
 * Extracts ClickUp task ID from URL or raw ID string.
 * @param {string} input 
 * @returns {string|null}
 */
export function extractClickUpTaskId(input) {
  if (!input || typeof input !== 'string') return null;
  const trimmed = input.trim();
  if (!trimmed) return null;

  // Full ClickUp URL format: https://app.clickup.com/t/8675309 or https://app.clickup.com/t/h/8675309
  const urlMatch = trimmed.match(/clickup\.com\/t\/(?:h\/)?([a-zA-Z0-9_-]+)/i);
  if (urlMatch) {
    return urlMatch[1];
  }

  // Plain task ID check (alphanumeric, length >= 3)
  if (/^[a-zA-Z0-9_-]{3,30}$/.test(trimmed)) {
    return trimmed;
  }

  return null;
}
