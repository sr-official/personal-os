/* Personal OS — XSS Sanitization & Input Validation Utilities */
(function (root) {
  'use strict';

  const PersonalOS = (root.PersonalOS = root.PersonalOS || {});
  PersonalOS.utils = PersonalOS.utils || {};

  const HTML_ESCAPE_MAP = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
    '/': '&#x2F;'
  };

  function escapeHtml(value) {
    if (value === null || value === undefined) return '';
    return String(value).replace(/[&<>"'/]/g, (char) => HTML_ESCAPE_MAP[char]);
  }

  function sanitizeText(value, maxLength = 2000) {
    if (value === null || value === undefined) return '';
    return String(value).trim().slice(0, maxLength);
  }

  function isValidUrl(url) {
    if (!url || typeof url !== 'string') return false;
    try {
      const parsed = new URL(url);
      return parsed.protocol === 'https:' || parsed.protocol === 'http:';
    } catch (_) {
      return false;
    }
  }

  PersonalOS.utils.escapeHtml = escapeHtml;
  PersonalOS.utils.sanitizeText = sanitizeText;
  PersonalOS.utils.isValidUrl = isValidUrl;

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { escapeHtml, sanitizeText, isValidUrl };
  }
})(typeof window !== 'undefined' ? window : globalThis);
