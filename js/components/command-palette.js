/* Personal OS — Global Search & Command Palette (Ctrl/Cmd + K) */
(function (root) {
  'use strict';

  const PersonalOS = (root.PersonalOS = root.PersonalOS || {});
  PersonalOS.components = PersonalOS.components || {};

  async function openCommandPalette() {
    const [tasks, notes, ideas, vocab] = await Promise.all([
      PersonalOS.core.db.getAll('Tasks'),
      PersonalOS.core.db.getAll('Notes'),
      PersonalOS.core.db.getAll('Ideas'),
      PersonalOS.core.db.getAll('EnglishVocabulary')
    ]);

    const navItems = PersonalOS.getAllNavItems().map((item) => ({
      type: 'Module',
      title: item.label,
      subtitle: item.desc,
      action: () => PersonalOS.router.navigate(item.id)
    }));

    const recordItems = [
      ...tasks.map((t) => ({
        type: 'Task',
        title: t.title,
        subtitle: `${t.category || 'General'} • ${t.priority} • ${t.status}`,
        action: () => PersonalOS.router.navigate('tasks')
      })),
      ...notes.map((n) => ({
        type: 'Note',
        title: n.title,
        subtitle: n.category || 'Knowledge',
        action: () => PersonalOS.router.navigate('notes')
      })),
      ...ideas.map((i) => ({
        type: 'Idea',
        title: i.title,
        subtitle: i.category || 'Future',
        action: () => PersonalOS.router.navigate('ideas')
      })),
      ...vocab.map((v) => ({
        type: 'Vocabulary',
        title: v.word,
        subtitle: v.meaning || 'English Centre',
        action: () => PersonalOS.router.navigate('english')
      }))
    ];

    const allItems = [...navItems, ...recordItems];

    PersonalOS.components.modal.open({
      title: 'Global Search & Jump',
      maxWidth: '560px',
      bodyHtml: `
        <input class="form-input" id="cmd-search-input" type="text" placeholder="Search modules, tasks, notes, ideas, or English words..." autocomplete="off" />
        <div class="command-results" id="cmd-results"></div>
      `,
      onMount: (el, close) => {
        const input = el.querySelector('#cmd-search-input');
        const resultsEl = el.querySelector('#cmd-results');

        const render = (query = '') => {
          const q = query.trim().toLowerCase();
          const matched = q
            ? allItems.filter(
                (item) =>
                  item.title.toLowerCase().includes(q) ||
                  item.subtitle.toLowerCase().includes(q) ||
                  item.type.toLowerCase().includes(q)
              )
            : allItems.slice(0, 12);

          if (matched.length === 0) {
            resultsEl.innerHTML = `<div class="empty-state"><p class="empty-state-desc">No modules or stored records match "${PersonalOS.utils.escapeHtml(query)}".</p></div>`;
            return;
          }

          resultsEl.innerHTML = matched
            .slice(0, 20)
            .map(
              (item, idx) => `
              <button type="button" class="command-item" data-idx="${idx}">
                <div style="min-width:0;">
                  <div style="font-weight:500;">${PersonalOS.utils.escapeHtml(item.title)}</div>
                  <div class="text-xs text-muted">${PersonalOS.utils.escapeHtml(item.subtitle)}</div>
                </div>
                <span class="badge badge-neutral">${PersonalOS.utils.escapeHtml(item.type)}</span>
              </button>
            `
            )
            .join('');

          resultsEl.querySelectorAll('.command-item').forEach((btn) => {
            btn.addEventListener('click', () => {
              const target = matched[Number(btn.dataset.idx)];
              close();
              if (target && target.action) target.action();
            });
          });
        };

        input.addEventListener('input', () => render(input.value));
        render('');
        input.focus();
      }
    });
  }

  PersonalOS.components.commandPalette = { open: openCommandPalette };
})(typeof window !== 'undefined' ? window : globalThis);
