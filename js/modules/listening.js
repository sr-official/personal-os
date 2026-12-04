/* Personal OS — English Listening Development Module (Milestone 4) */
(function (root) {
  'use strict';

  const PersonalOS = (root.PersonalOS = root.PersonalOS || {});
  PersonalOS.modules = PersonalOS.modules || {};

  function openListeningModal(existing = null) {
    const esc = PersonalOS.utils.escapeHtml;
    const today = PersonalOS.utils.date.getISODateToday();
    const l = existing || {
      title: '',
      source: '',
      resourceUrl: '',
      topicCategory: 'Academic / TED',
      difficulty: 'Intermediate',
      durationMinutes: 15,
      scorePercent: '',
      mistakesNotes: '',
      date: today
    };

    PersonalOS.components.modal.open({
      title: existing ? 'Edit Listening Activity' : 'Log Listening Activity',
      maxWidth: '540px',
      bodyHtml: `
        <form id="listening-form">
          <div class="form-group">
            <label class="form-label" for="ls-title">Resource Title</label>
            <input class="form-input" id="ls-title" type="text" required value="${esc(l.title)}" placeholder="e.g., BBC 6 Minute English — Workplace Productivity" />
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="ls-src">Source</label>
              <input class="form-input" id="ls-src" type="text" value="${esc(l.source || '')}" placeholder="BBC, TED, IELTS Cambridge..." />
            </div>
            <div class="form-group">
              <label class="form-label" for="ls-dur">Duration (Minutes)</label>
              <input class="form-input" id="ls-dur" type="number" min="1" max="300" value="${Number(l.durationMinutes || 15)}" />
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="ls-diff">Difficulty</label>
              <select class="form-select" id="ls-diff">
                ${['Foundation', 'Intermediate', 'Advanced', 'IELTS'].map((d) => `<option value="${d}" ${l.difficulty === d ? 'selected' : ''}>${d}</option>`).join('')}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label" for="ls-score">Comprehension Score (%)</label>
              <input class="form-input" id="ls-score" type="number" min="0" max="100" value="${esc(l.scorePercent)}" placeholder="e.g., 85" />
            </div>
          </div>
          <div class="form-group">
            <label class="form-label" for="ls-url">Audio / Video Resource URL</label>
            <input class="form-input" id="ls-url" type="url" value="${esc(l.resourceUrl || '')}" placeholder="https://..." />
          </div>
          <div class="form-group" style="margin-bottom:0;">
            <label class="form-label" for="ls-notes">Listening Notes &amp; Mistakes Tracked</label>
            <textarea class="form-textarea" id="ls-notes" placeholder="Missed words, accents, comprehension notes...">${esc(l.mistakesNotes || '')}</textarea>
          </div>
        </form>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" id="ls-cancel">Cancel</button>
        <button type="submit" form="listening-form" class="btn btn-primary">${existing ? 'Update' : 'Save Activity'}</button>
      `,
      onMount: (el, close) => {
        el.querySelector('#ls-cancel').addEventListener('click', close);
        el.querySelector('#listening-form').addEventListener('submit', async (e) => {
          e.preventDefault();
          const title = PersonalOS.utils.sanitizeText(el.querySelector('#ls-title').value, 220);
          if (!title) return;
          const urlRaw = el.querySelector('#ls-url').value.trim();
          const payload = {
            title,
            source: PersonalOS.utils.sanitizeText(el.querySelector('#ls-src').value, 120),
            resourceUrl: PersonalOS.utils.isValidUrl(urlRaw) ? urlRaw : '',
            difficulty: el.querySelector('#ls-diff').value,
            durationMinutes: Math.max(1, Number(el.querySelector('#ls-dur').value || 15)),
            scorePercent: el.querySelector('#ls-score').value ? Number(el.querySelector('#ls-score').value) : null,
            mistakesNotes: PersonalOS.utils.sanitizeText(el.querySelector('#ls-notes').value, 1500),
            date: existing ? existing.date : today
          };
          if (existing) await PersonalOS.core.db.update('EnglishListening', existing.id, payload);
          else await PersonalOS.core.db.create('EnglishListening', payload);
          PersonalOS.components.toast.show('Listening activity saved.', 'success');
          close();
        });
      }
    });
  }

  async function render(container) {
    const esc = PersonalOS.utils.escapeHtml;
    const rows = await PersonalOS.core.db.getAll('EnglishListening');
    const totalMins = rows.reduce((s, r) => s + Number(r.durationMinutes || 0), 0);

    container.innerHTML = `
      <div class="filter-toolbar">
        <span class="text-xs text-muted">${rows.length} listening sessions • ${totalMins} total minutes</span>
        <button type="button" class="btn btn-primary" id="btn-add-listening">+ Log Listening Activity</button>
      </div>
      ${
        rows.length === 0
          ? `<div class="card"><div class="empty-state"><div class="empty-state-title">No listening records yet</div><p class="empty-state-desc">Log podcasts, lectures, and IELTS listening drills with comprehension scores and mistake notes.</p></div></div>`
          : `<div class="card"><div class="record-list">
               ${rows
                 .map(
                   (r) => `
                   <div class="record-row">
                     <div class="record-main">
                       <div class="record-title">${esc(r.title)}</div>
                       <div class="record-sub">${esc(r.source || 'Resource')} • ${r.durationMinutes} min • ${esc(r.difficulty)}${r.scorePercent !== null && r.scorePercent !== undefined ? ` • Score: ${r.scorePercent}%` : ''} • ${esc(r.date)}</div>
                     </div>
                     <div style="display:flex; gap:6px; align-items:center;">
                       ${r.resourceUrl ? `<a class="btn btn-secondary" href="${esc(r.resourceUrl)}" target="_blank" rel="noopener noreferrer">Open</a>` : ''}
                       <button type="button" class="btn-icon" data-ls-edit="${esc(r.id)}"><i data-lucide="pencil"></i></button>
                       <button type="button" class="btn-icon" data-ls-del="${esc(r.id)}"><i data-lucide="trash-2"></i></button>
                     </div>
                   </div>
                 `
                 )
                 .join('')}
             </div></div>`
      }
    `;

    container.querySelector('#btn-add-listening').addEventListener('click', () => openListeningModal(null));
    container.querySelectorAll('[data-ls-edit]').forEach((b) => {
      b.addEventListener('click', () => {
        const r = rows.find((x) => x.id === b.dataset.lsEdit);
        if (r) openListeningModal(r);
      });
    });
    container.querySelectorAll('[data-ls-del]').forEach((b) => {
      b.addEventListener('click', () => {
        const r = rows.find((x) => x.id === b.dataset.lsDel);
        if (!r) return;
        PersonalOS.components.modal.confirm({
          title: 'Delete Listening Record?',
          message: `Remove "${r.title}"?`,
          confirmLabel: 'Delete',
          danger: true,
          onConfirm: async () => PersonalOS.core.db.softDelete('EnglishListening', r.id)
        });
      });
    });
    if (root.lucide) root.lucide.createIcons();
  }

  PersonalOS.modules.listening = { render, openListeningModal };
})(typeof window !== 'undefined' ? window : globalThis);
