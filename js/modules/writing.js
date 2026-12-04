/* Personal OS — English Writing Practice Centre with Revision History (Milestone 4) */
(function (root) {
  'use strict';

  const PersonalOS = (root.PersonalOS = root.PersonalOS || {});
  PersonalOS.modules = PersonalOS.modules || {};

  function countWords(text) {
    const cleaned = String(text || '').trim();
    return cleaned ? cleaned.split(/\s+/).length : 0;
  }

  function appendRevisionHistory(existing, nextDraft) {
    const history = Array.isArray(existing && existing.revisionHistory)
      ? existing.revisionHistory.slice()
      : [];
    if (existing && existing.draft && existing.draft !== nextDraft) {
      history.push({
        savedAt: new Date().toISOString(),
        wordCount: countWords(existing.draft),
        content: existing.draft
      });
    }
    return history;
  }

  function openWritingModal(existing = null) {
    const esc = PersonalOS.utils.escapeHtml;
    const today = PersonalOS.utils.date.getISODateToday();
    const w = existing || {
      title: '',
      category: PersonalOS.CONFIG.WRITING_CATEGORIES[0],
      date: today,
      draft: '',
      revisedVersion: '',
      selfAssessment: '',
      grammarMistakes: '',
      vocabImprovements: '',
      feedbackNotes: '',
      revisionHistory: []
    };

    PersonalOS.components.modal.open({
      title: existing ? 'Edit & Revise Writing Entry' : 'New Writing Submission',
      maxWidth: '640px',
      bodyHtml: `
        <form id="writing-form">
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="wr-title">Title</label>
              <input class="form-input" id="wr-title" type="text" required value="${esc(w.title)}" placeholder="e.g., IELTS Task 2 — Remote Work & Productivity" />
            </div>
            <div class="form-group">
              <label class="form-label" for="wr-cat">Category</label>
              <select class="form-select" id="wr-cat">
                ${PersonalOS.CONFIG.WRITING_CATEGORIES.map((c) => `<option value="${esc(c)}" ${w.category === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}
              </select>
            </div>
          </div>
          <div class="form-group">
            <label class="form-label" for="wr-draft">Draft (<span id="wr-wc">${countWords(w.draft)}</span> words — earlier drafts are preserved automatically on edit)</label>
            <textarea class="form-textarea" id="wr-draft" style="min-height:110px;" placeholder="Write your draft here...">${esc(w.draft || '')}</textarea>
          </div>
          <div class="form-group">
            <label class="form-label" for="wr-rev">Revised Version (<span id="wr-rev-wc">${countWords(w.revisedVersion)}</span> words)</label>
            <textarea class="form-textarea" id="wr-rev" style="min-height:90px;" placeholder="Polished / revised text...">${esc(w.revisedVersion || '')}</textarea>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="wr-gr">Grammar Mistakes Noted</label>
              <input class="form-input" id="wr-gr" type="text" value="${esc(w.grammarMistakes || '')}" placeholder="Subject-verb, articles, tense..." />
            </div>
            <div class="form-group">
              <label class="form-label" for="wr-vb">Vocabulary Improvements</label>
              <input class="form-input" id="wr-vb" type="text" value="${esc(w.vocabImprovements || '')}" placeholder="Upgraded academic words..." />
            </div>
          </div>
          <div class="form-group" style="margin-bottom:0;">
            <label class="form-label" for="wr-fb">Self-Assessment &amp; Feedback Notes</label>
            <input class="form-input" id="wr-fb" type="text" value="${esc(w.feedbackNotes || '')}" placeholder="Coherence, task response, mentor notes..." />
          </div>
          ${
            (w.revisionHistory || []).length > 0
              ? `<div style="margin-top:12px; padding-top:10px; border-top:1px solid var(--border-subtle);">
                   <div class="text-xs text-muted">Preserved Earlier Drafts: ${w.revisionHistory.length}</div>
                 </div>`
              : ''
          }
        </form>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" id="wr-cancel">Cancel</button>
        <button type="submit" form="writing-form" class="btn btn-primary">${existing ? 'Save Revision' : 'Save Writing'}</button>
      `,
      onMount: (el, close) => {
        const draftEl = el.querySelector('#wr-draft');
        const revEl = el.querySelector('#wr-rev');
        draftEl.addEventListener('input', () => { el.querySelector('#wr-wc').textContent = countWords(draftEl.value); });
        revEl.addEventListener('input', () => { el.querySelector('#wr-rev-wc').textContent = countWords(revEl.value); });
        el.querySelector('#wr-cancel').addEventListener('click', close);

        el.querySelector('#writing-form').addEventListener('submit', async (e) => {
          e.preventDefault();
          const title = PersonalOS.utils.sanitizeText(el.querySelector('#wr-title').value, 220);
          if (!title) return;
          const draft = draftEl.value.trim();
          const revisedVersion = revEl.value.trim();
          const history = appendRevisionHistory(existing, draft);
          const payload = {
            title,
            category: el.querySelector('#wr-cat').value,
            date: existing ? existing.date : today,
            draft,
            revisedVersion,
            wordCount: countWords(revisedVersion || draft),
            grammarMistakes: PersonalOS.utils.sanitizeText(el.querySelector('#wr-gr').value, 500),
            vocabImprovements: PersonalOS.utils.sanitizeText(el.querySelector('#wr-vb').value, 500),
            feedbackNotes: PersonalOS.utils.sanitizeText(el.querySelector('#wr-fb').value, 500),
            revisionHistory: history
          };
          if (existing) await PersonalOS.core.db.update('EnglishWriting', existing.id, payload);
          else await PersonalOS.core.db.create('EnglishWriting', payload);
          PersonalOS.components.toast.show('Writing saved with revision history preserved.', 'success');
          close();
        });
      }
    });
  }

  async function render(container) {
    const esc = PersonalOS.utils.escapeHtml;
    const rows = await PersonalOS.core.db.getAll('EnglishWriting');

    container.innerHTML = `
      <div class="filter-toolbar">
        <span class="text-xs text-muted">${rows.length} writing submissions • Earlier drafts are preserved automatically on revision</span>
        <button type="button" class="btn btn-primary" id="btn-add-writing">+ New Writing</button>
      </div>
      ${
        rows.length === 0
          ? `<div class="card"><div class="empty-state"><div class="empty-state-title">No writing submissions yet</div><p class="empty-state-desc">Practice essays, emails, reports, and IELTS Writing Task 1 &amp; 2 with live word count and draft history.</p></div></div>`
          : `<div class="card"><div class="record-list">
               ${rows
                 .map(
                   (r) => `
                   <div class="record-row">
                     <div class="record-main">
                       <div class="record-title">${esc(r.title)} <span class="badge badge-english">${esc(r.category)}</span></div>
                       <div class="record-sub">${r.wordCount || countWords(r.draft)} words • ${(r.revisionHistory || []).length} archived draft(s) • ${esc(r.date)}</div>
                     </div>
                     <div style="display:flex; gap:6px;">
                       <button type="button" class="btn btn-secondary" data-wr-edit="${esc(r.id)}">Revise</button>
                       <button type="button" class="btn-icon" data-wr-del="${esc(r.id)}"><i data-lucide="trash-2"></i></button>
                     </div>
                   </div>
                 `
                 )
                 .join('')}
             </div></div>`
      }
    `;

    container.querySelector('#btn-add-writing').addEventListener('click', () => openWritingModal(null));
    container.querySelectorAll('[data-wr-edit]').forEach((b) => {
      b.addEventListener('click', () => {
        const r = rows.find((x) => x.id === b.dataset.wrEdit);
        if (r) openWritingModal(r);
      });
    });
    container.querySelectorAll('[data-wr-del]').forEach((b) => {
      b.addEventListener('click', () => {
        const r = rows.find((x) => x.id === b.dataset.wrDel);
        if (!r) return;
        PersonalOS.components.modal.confirm({
          title: 'Delete Writing Entry?',
          message: `Remove "${r.title}" and its draft history?`,
          confirmLabel: 'Delete',
          danger: true,
          onConfirm: async () => PersonalOS.core.db.softDelete('EnglishWriting', r.id)
        });
      });
    });
    if (root.lucide) root.lucide.createIcons();
  }

  PersonalOS.modules.writing = { render, openWritingModal, countWords, appendRevisionHistory };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = PersonalOS.modules.writing;
  }
})(typeof window !== 'undefined' ? window : globalThis);
