/* Personal OS — Safe LocalStorage Wrapper */
(function (root) {
  'use strict';

  const PersonalOS = (root.PersonalOS = root.PersonalOS || {});
  PersonalOS.utils = PersonalOS.utils || {};

  const memoryFallback = new Map();

  function get(key, defaultValue = null) {
    try {
      if (typeof localStorage !== 'undefined') {
        const val = localStorage.getItem(key);
        return val !== null ? val : defaultValue;
      }
    } catch (_) {
      // Sandbox or privacy mode fallback
    }
    return memoryFallback.has(key) ? memoryFallback.get(key) : defaultValue;
  }

  function set(key, value) {
    const strVal = String(value);
    memoryFallback.set(key, strVal);
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(key, strVal);
        return true;
      }
    } catch (_) {
      // Sandbox fallback
    }
    return false;
  }

  function remove(key) {
    memoryFallback.delete(key);
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.removeItem(key);
      }
    } catch (_) {
      // Sandbox fallback
    }
  }

  PersonalOS.utils.storage = { get, set, remove };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = PersonalOS.utils.storage;
  }
})(typeof window !== 'undefined' ? window : globalThis);
