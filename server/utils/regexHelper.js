/**
 * Escapes special regular expression characters in user-provided search strings
 * to prevent ReDoS and unintended regex behavior.
 */
export const escapeRegex = (str) => {
  if (!str || typeof str !== 'string') return '';
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
};
