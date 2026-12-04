/* Personal OS — Toast Notification Component */
(function (root) {
  'use strict';

  const PersonalOS = (root.PersonalOS = root.PersonalOS || {});
  PersonalOS.components = PersonalOS.components || {};

  function ensureContainer() {
    let el = document.getElementById('toast-container');
    if (!el) {
      el = document.createElement('div');
      el.id = 'toast-container';
      el.className = 'toast-container';
      el.setAttribute('aria-live', 'polite');
      document.body.appendChild(el);
    }
    return el;
  }

  function showToast(message, type = 'info', duration = 3200) {
    const container = ensureContainer();
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.innerHTML = `
      <span>${PersonalOS.utils.escapeHtml(message)}</span>
      <button type="button" class="btn-ghost" aria-label="Dismiss notification">&times;</button>
    `;

    const dismiss = () => {
      if (toast.parentNode) toast.parentNode.removeChild(toast);
    };

    toast.querySelector('button').addEventListener('click', dismiss);
    container.appendChild(toast);
    if (duration > 0) {
      setTimeout(dismiss, duration);
    }
  }

  PersonalOS.components.toast = { show: showToast };
})(typeof window !== 'undefined' ? window : globalThis);
