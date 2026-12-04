/* Personal OS — English Reading Development & Library Module (Milestone 4) */
(function (root) {
  'use strict';

  const PersonalOS = (root.PersonalOS = root.PersonalOS || {});
  PersonalOS.modules = PersonalOS.modules || {};

  function openReadingModal(existing = null) {
    const esc = PersonalOS.utils.escapeHtml;
    const today = PersonalOS.utils.date.getISODateToday();
    const r = existing || {
      title: '',
      resourceType: 'Article',
      chapterOrProgress: '',
      resourceUrl: '',
      difficulty: 'Intermediate',
      durationMinutes: 20,
      comprehensionScore: '',
      newVocabCollected: '',
      summary: '',
      date: today
    };

    PersonalOS.components.modal.open({
      title: existing ? 'Edit Reading Entry' : 'Log Reading Activity',
      maxWidth: '580px',
      bodyHtml: `
        <form id="reading-form">
          <div class="form-group">
            <label class="form-label" for="rd-title">Article / Book Title</label>
            <input class="form-input" id="rd-title" type="text" required value="${esc(r.title)}" placeholder="e.g., Harvard Business Review — Strategic HRM" />
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="rd-type">Type</label>
              <select class="form-select" id="rd-type">
                ${['Article', 'Book / Chapter', 'Academic Paper', 'IELTS Passage', 'News / Opinion'].map((t) => `<option value="${t}" ${r.resourceType === t ? 'selected' : ''}>${t}</option>`).join('')}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label" for="rd-dur">Duration (Minutes)</label>
              <input class="form-input" id="rd-dur" type="number" min="1" max="300" value="${Number(r.durationMinutes || 20)}" />
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="rd-diff">Difficulty</label>
              <select class="form-select" id="rd-diff">
                ${['Foundation', 'Intermediate', 'Advanced', 'Academic/IELTS'].map((d) => `<option value="${d}" ${r.difficulty === d ? 'selected' : ''}>${d}</option>`).join('')}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label" for="rd-score">Comprehension Score (%)</label>
              <input class="form-input" id="rd-score" type="number" min="0" max="100" value="${esc(r.comprehensionScore)}" placeholder="Optional" />
            </div>
          </div>
          <div class="form-group">
            <label class="form-label" for="rd-url">Link (Optional)</label>
            <input class="form-input" id="rd-url" type="url" value="${esc(r.resourceUrl || '')}" placeholder="https://..." />
          </div>
          <div class="form-group">
            <label class="form-label" for="rd-vocab">New Vocabulary Collected</label>
            <input class="form-input" id="rd-vocab" type="text" value="${esc(r.newVocabCollected || '')}" placeholder="comma-separated new words" />
          </div>
          <div class="form-group" style="margin-bottom:0;">
            <label class="form-label" for="rd-sum">Summary Writing</label>
            <textarea class="form-textarea" id="rd-sum" placeholder="Write a concise summary in your own words...">${esc(r.summary || '')}</textarea>
          </div>
        </form>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" id="rd-cancel">Cancel</button>
        <button type="submit" form="reading-form" class="btn btn-primary">${existing ? 'Update' : 'Save Reading'}</button>
      `,
      onMount: (el, close) => {
        el.querySelector('#rd-cancel').addEventListener('click', close);
        el.querySelector('#reading-form').addEventListener('submit', async (e) => {
          e.preventDefault();
          const title = PersonalOS.utils.sanitizeText(el.querySelector('#rd-title').value, 220);
          if (!title) return;
          const urlRaw = el.querySelector('#rd-url').value.trim();
          const payload = {
            title,
            resourceType: el.querySelector('#rd-type').value,
            difficulty: el.querySelector('#rd-diff').value,
            durationMinutes: Math.max(1, Number(el.querySelector('#rd-dur').value || 20)),
            comprehensionScore: el.querySelector('#rd-score').value ? Number(el.querySelector('#rd-score').value) : null,
            resourceUrl: PersonalOS.utils.isValidUrl(urlRaw) ? urlRaw : '',
            newVocabCollected: PersonalOS.utils.sanitizeText(el.querySelector('#rd-vocab').value, 300),
            summary: PersonalOS.utils.sanitizeText(el.querySelector('#rd-sum').value, 2000),
            date: existing ? existing.date : today
          };
          if (existing) await PersonalOS.core.db.update('EnglishReading', existing.id, payload);
          else await PersonalOS.core.db.create('EnglishReading', payload);
          PersonalOS.components.toast.show('Reading record saved.', 'success');
          close();
        });
      }
    });
  }

  async function render(container) {
    const esc = PersonalOS.utils.escapeHtml;
    const rows = await PersonalOS.core.db.getAll('EnglishReading');
    const totalMins = rows.reduce((s, r) => s + Number(r.durationMinutes || 0), 0);

    container.innerHTML = `
      <div class="filter-toolbar">
        <span class="text-xs text-muted">${rows.length} reading entries • ${totalMins} total minutes</span>
        <button type="button" class="btn btn-primary" id="btn-add-reading">+ Log Reading Activity</button>
      </div>
      ${
        rows.length === 0
          ? `<div class="card"><div class="empty-state"><div class="empty-state-title">Your personal reading library is empty</div><p class="empty-state-desc">Track articles, books, IELTS passages, collected vocabulary, and summary reflections.</p></div></div>`
          : `<div class="card"><div class="record-list">
               ${rows
                 .map(
                   (r) => `
                   <div class="record-row">
                     <div class="record-main">
                       <div class="record-title">${esc(r.title)} <span class="badge badge-neutral">${esc(r.resourceType)}</span></div>
                       <div class="record-sub">${r.durationMinutes} min • ${esc(r.difficulty)}${r.comprehensionScore !== null && r.comprehensionScore !== undefined ? ` • Score: ${r.comprehensionScore}%` : ''} • ${esc(r.date)}</div>
                     </div>
                     <div style="display:flex; gap:6px; align-items:center;">
                       ${r.resourceUrl ? `<a class="btn btn-secondary" href="${esc(r.resourceUrl)}" target="_blank" rel="noopener noreferrer">Open</a>` : ''}
                       <button type="button" class="btn-icon" data-rd-edit="${esc(r.id)}"><i data-lucide="pencil"></i></button>
                       <button type="button" class="btn-icon" data-rd-del="${esc(r.id)}"><i data-lucide="trash-2"></i></button>
                     </div>
                   </div>
                 `
                 )
                 .join('')}
             </div></div>`
      }
    `;

    container.querySelector('#btn-add-reading').addEventListener('click', () => openReadingModal(null));
    container.querySelectorAll('[data-rd-edit]').forEach((b) => {
      b.addEventListener('click', () => {
        const r = rows.find((x) => x.id === b.dataset.rdEdit);
        if (r) openReadingModal(r);
      });
    });
    container.querySelectorAll('[data-rd-del]').forEach((b) => {
      b.addEventListener('click', () => {
        const r = rows.find((x) => x.id === b.dataset.rdDel);
        if (!r) return;
        PersonalOS.components.modal.confirm({
          title: 'Delete Reading Entry?',
          message: `Remove "${r.title}"?`,
          confirmLabel: 'Delete',
          danger: true,
          onConfirm: async () => PersonalOS.core.db.softDelete('EnglishReading', r.id)
        });
      });
    });
    if (root.lucide) root.lucide.createIcons();
  }

  PersonalOS.modules.reading = { render, openReadingModal };
})(typeof window !== 'undefined' ? window : globalThis);
