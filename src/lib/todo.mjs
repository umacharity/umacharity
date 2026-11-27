// Placeholder convention, shared by the site and the scripts.
//
//   Text:  {{TODO:<id> | <what is needed> | <format/length> | <owner>}}
//   Image: {{IMG:<id> | <intended subject> | <recommended dimensions> | <owner>}}
//
// The `owner` is one of OWNERS.

export const OWNERS = ['charity', 'safeguarding', 'designer', 'trustees'];

// Built with RegExp() so this source file doesn't match itself when scanned.
const OPEN = String.raw`\{\{`;
const CLOSE = String.raw`\}\}`;
const FIELD = String.raw`([^|{}]+?)`;
const SEP = String.raw`\s*\|\s*`;
const WS = String.raw`\s*`;
export const PLACEHOLDER_SOURCE =
  `${OPEN}(TODO|IMG):${WS}${FIELD}${SEP}${FIELD}${SEP}${FIELD}${SEP}${FIELD}${WS}${CLOSE}`;

export function placeholderRegex() {
  return new RegExp(PLACEHOLDER_SOURCE, 'g');
}

/** Parse one match array into a placeholder object. */
function fromMatch(m) {
  return {
    kind: m[1] === 'IMG' ? 'image' : 'text',
    id: m[2].trim(),
    need: m[3].trim(),
    format: m[4].trim(),
    owner: m[5].trim(),
    raw: m[0],
  };
}

/** Find all placeholders in a string. */
export function findPlaceholders(text) {
  if (typeof text !== 'string') return [];
  return [...text.matchAll(placeholderRegex())].map(fromMatch);
}

/** True if the string contains any placeholder. */
export function hasPlaceholder(text) {
  return typeof text === 'string' && placeholderRegex().test(text);
}

/** If the whole string is exactly one placeholder, return it. */
export function asPlaceholder(text) {
  if (typeof text !== 'string') return null;
  const t = text.trim();
  const m = new RegExp(`^${PLACEHOLDER_SOURCE}$`).exec(t);
  return m ? fromMatch(m) : null;
}

/**
 * Split a string into an array of plain-text parts and placeholder objects,
 * so templates can render placeholders as visible boxes.
 */
export function splitPlaceholders(text) {
  if (typeof text !== 'string') return [];
  const parts = [];
  let last = 0;
  for (const m of text.matchAll(placeholderRegex())) {
    if (m.index > last) parts.push(text.slice(last, m.index));
    parts.push(fromMatch(m));
    last = m.index + m[0].length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return parts;
}

/** Plain-text version for <title>, meta tags and aria labels. */
export function plainText(text, fallback = '') {
  if (typeof text !== 'string') return fallback;
  const out = text.replace(placeholderRegex(), (...m) => `[${m[2].trim()}]`).trim();
  return out || fallback;
}
