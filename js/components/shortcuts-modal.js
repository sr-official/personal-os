/* Personal OS — Keyboard Shortcuts Modal */
(function (root) {
  'use strict';

  const PersonalOS = (root.PersonalOS = root.PersonalOS || {});
  PersonalOS.components = PersonalOS.components || {};

  const SHORTCUTS = [
    { keys: 'Ctrl / Cmd + K', desc: 'Open Global Search & Command Palette' },
    { keys: 'Alt + N', desc: 'Open Universal Quick Capture' },
    { keys: 'Alt + D', desc: 'Jump to Main Dashboard' },
    { keys: 'Alt + E', desc: 'Jump to English Language Centre' },
    { keys: 'Alt + S', desc: 'Jump to Settings & Data Management' },
    { keys: 'Alt + B', desc: 'Toggle Sidebar Collapse' },
    { keys: 'Alt + T', desc: 'Toggle Dark / Light Theme' },
    { keys: '?', desc: 'Open Keyboard Shortcuts Reference' },
    { keys: 'Esc', desc: 'Close Active Modal or Mobile Drawer' }
  ];

  function openShortcutsModal() {
    const rows = SHORTCUTS.map(
      (s) => `
      <tr>
        <td><span class="kbd">${PersonalOS.utils.escapeHtml(s.keys)}</span></td>
        <td>${PersonalOS.utils.escapeHtml(s.desc)}</td>
      </tr>
    `
    ).join('');

    PersonalOS.components.modal.open({
      title: 'Keyboard Shortcuts',
      maxWidth: '480px',
      bodyHtml: `
        <table class="data-table">
          <thead>
            <tr><th>Shortcut</th><th>Action</th></tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>
      `
    });
  }

  PersonalOS.components.shortcutsModal = { open: openShortcutsModal };
})(typeof window !== 'undefined' ? window : globalThis);
