/* Personal OS — Theme Manager (Dark / Light Persistence) */
(function (root) {
  'use strict';

  const PersonalOS = (root.PersonalOS = root.PersonalOS || {});
  PersonalOS.core = PersonalOS.core || {};

  function getPreferredTheme() {
    const key = PersonalOS.CONFIG.STORAGE_KEYS.THEME;
    const saved = PersonalOS.utils.storage.get(key, null);
    if (saved === 'dark' || saved === 'light') return saved;
    if (typeof window !== 'undefined' && window.matchMedia) {
      return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }
    return 'light';
  }

  function applyTheme(theme) {
    const valid = theme === 'dark' ? 'dark' : 'light';
    if (typeof document !== 'undefined') {
      document.documentElement.setAttribute('data-theme', valid);
    }
    PersonalOS.utils.storage.set(PersonalOS.CONFIG.STORAGE_KEYS.THEME, valid);
    if (PersonalOS.core.events) {
      PersonalOS.core.events.emit('theme:change', valid);
    }
    return valid;
  }

  function toggleTheme() {
    const current = getPreferredTheme();
    return applyTheme(current === 'dark' ? 'light' : 'dark');
  }

  PersonalOS.core.theme = {
    get: getPreferredTheme,
    apply: applyTheme,
    toggle: toggleTheme
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = PersonalOS.core.theme;
  }
})(typeof window !== 'undefined' ? window : globalThis);
