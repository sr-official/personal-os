/* Personal OS — Reusable In-Page Modal & Confirmation Dialog */
(function (root) {
  'use strict';

  const PersonalOS = (root.PersonalOS = root.PersonalOS || {});
  PersonalOS.components = PersonalOS.components || {};

  let activeModal = null;

  function closeModal() {
    if (!activeModal) return;
    activeModal.classList.remove('open');
    const toRemove = activeModal;
    activeModal = null;
    setTimeout(() => {
      if (toRemove.parentNode) toRemove.parentNode.removeChild(toRemove);
    }, 150);
  }

  function openModal({ title, bodyHtml, footerHtml = '', maxWidth = '520px', onMount = null }) {
    closeModal();
    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');

    overlay.innerHTML = `
      <div class="modal-dialog" style="max-width: ${maxWidth}">
        <div class="modal-header">
          <h3 class="section-title">${PersonalOS.utils.escapeHtml(title)}</h3>
          <button type="button" class="btn-icon modal-close-btn" aria-label="Close dialog">
            <i data-lucide="x"></i>
          </button>
        </div>
        <div class="modal-body">${bodyHtml}</div>
        ${footerHtml ? `<div class="modal-footer">${footerHtml}</div>` : ''}
      </div>
    `;

    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) closeModal();
    });
    overlay.querySelector('.modal-close-btn').addEventListener('click', closeModal);

    document.body.appendChild(overlay);
    activeModal = overlay;

    if (root.lucide && typeof root.lucide.createIcons === 'function') {
      root.lucide.createIcons({ nodes: [overlay] });
    }

    requestAnimationFrame(() => overlay.classList.add('open'));
    if (typeof onMount === 'function') {
      onMount(overlay, closeModal);
    }
    return overlay;
  }

  function confirmDialog({ title, message, confirmLabel = 'Confirm', danger = false, onConfirm }) {
    const btnClass = danger ? 'btn btn-danger' : 'btn btn-primary';
    openModal({
      title,
      bodyHtml: `<p class="text-secondary">${PersonalOS.utils.escapeHtml(message)}</p>`,
      footerHtml: `
        <button type="button" class="btn btn-secondary" data-action="cancel">Cancel</button>
        <button type="button" class="${btnClass}" data-action="confirm">${PersonalOS.utils.escapeHtml(confirmLabel)}</button>
      `,
      maxWidth: '420px',
      onMount: (el, close) => {
        el.querySelector('[data-action="cancel"]').addEventListener('click', close);
        el.querySelector('[data-action="confirm"]').addEventListener('click', async () => {
          close();
          if (typeof onConfirm === 'function') await onConfirm();
        });
      }
    });
  }

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && activeModal) {
      closeModal();
    }
  });

  PersonalOS.components.modal = {
    open: openModal,
    close: closeModal,
    confirm: confirmDialog
  };
})(typeof window !== 'undefined' ? window : globalThis);
