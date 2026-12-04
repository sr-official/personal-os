/* Personal OS — UUID v4 Generator */
(function (root) {
  'use strict';

  const PersonalOS = (root.PersonalOS = root.PersonalOS || {});
  PersonalOS.utils = PersonalOS.utils || {};

  function generateUUID() {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID();
    }
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
      const r = (Math.random() * 16) | 0;
      const v = c === 'x' ? r : (r & 0x3) | 0x8;
      return v.toString(16);
    });
  }

  PersonalOS.utils.uuid = generateUUID;

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { generateUUID };
  }
})(typeof window !== 'undefined' ? window : globalThis);
