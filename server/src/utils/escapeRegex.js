/**
 * Escapes special regular-expression characters so user search strings
 * cannot trigger catastrophic backtracking (ReDoS) or syntax errors.
 */
export const escapeRegex = (value) => String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
