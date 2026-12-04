/* Personal OS — Pronunciation & Fluency Notebook Module (Milestone 4) */
(function (root) {
  'use strict';

  const PersonalOS = (root.PersonalOS = root.PersonalOS || {});
  PersonalOS.modules = PersonalOS.modules || {};

  function openPronunciationModal(existing = null) {
    const esc = PersonalOS.utils.escapeHtml;
    const today = PersonalOS.utils.date.getISODateToday();
    const p = existing || {
      word: '',
      phonetic: '',
      resourceUrl: '',
      commonMistake: '',
      practiceNotes: '',
      reviewDate: today
    };

    PersonalOS.components.modal.open({
      title: existing ? 'Edit Pronunciation Entry' : 'Add Difficult Word to Pronunciation Notebook',
      maxWidth: '520px',
      bodyHtml: `
        <form id="pron-form">
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="pr-word">Difficult Word</label>
              <input class="form-input" id="pr-word" type="text" required value="${esc(p.word)}" placeholder="e.g., Entrepreneur" />
            </div>
            <div class="form-group">
              <label class="form-label" for="pr-ipa">IPA Phonetic Transcription</label>
              <input class="form-input" id="pr-ipa" type="text" value="${esc(p.phonetic || '')}" placeholder="e.g., /ˌɒn.trə.prəˈnɜːr/" />
            </div>
          </div>
          <div class="form-group">
            <label class="form-label" for="pr-mis">Common Pronunciation Mistake</label>
            <input class="form-input" id="pr-mis" type="text" value="${esc(p.commonMistake || '')}" placeholder="Stress syllable or vowel sound to fix..." />
          </div>
          <div class="form-group">
            <label class="form-label" for="pr-url">Dictionary / Audio Reference URL</label>
            <input class="form-input" id="pr-url" type="url" value="${esc(p.resourceUrl || '')}" placeholder="https://dictionary.cambridge.org/..." />
          </div>
          <div class="form-group" style="margin-bottom:0;">
            <label class="form-label" for="pr-notes">Practice Notes</label>
            <textarea class="form-textarea" id="pr-notes" placeholder="Shadowing cues and drill sentences...">${esc(p.practiceNotes || '')}</textarea>
          </div>
        </form>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" id="pr-cancel">Cancel</button>
        <button type="submit" form="pron-form" class="btn btn-primary">${existing ? 'Update' : 'Save Word'}</button>
      `,
      onMount: (el, close) => {
        el.querySelector('#pr-cancel').addEventListener('click', close);
        el.querySelector('#pron-form').addEventListener('submit', async (e) => {
          e.preventDefault();
          const word = PersonalOS.utils.sanitizeText(el.querySelector('#pr-word').value, 120);
          if (!word) return;
          const urlRaw = el.querySelector('#pr-url').value.trim();
          const payload = {
            word,
            phonetic: PersonalOS.utils.sanitizeText(el.querySelector('#pr-ipa').value, 100),
            commonMistake: PersonalOS.utils.sanitizeText(el.querySelector('#pr-mis').value, 300),
            resourceUrl: PersonalOS.utils.isValidUrl(urlRaw) ? urlRaw : '',
            practiceNotes: PersonalOS.utils.sanitizeText(el.querySelector('#pr-notes').value, 1000),
            reviewDate: today
          };
          if (existing) await PersonalOS.core.db.update('EnglishPronunciation', existing.id, payload);
          else await PersonalOS.core.db.create('EnglishPronunciation', payload);
          PersonalOS.components.toast.show('Pronunciation entry saved.', 'success');
          close();
        });
      }
    });
  }

  async function render(container) {
    const esc = PersonalOS.utils.escapeHtml;
    const rows = await PersonalOS.core.db.getAll('EnglishPronunciation');

    container.innerHTML = `
      <div class="filter-toolbar">
        <span class="text-xs text-muted">${rows.length} difficult words tracked in your pronunciation notebook</span>
        <button type="button" class="btn btn-primary" id="btn-add-pron">+ Add Word</button>
      </div>
      ${
        rows.length === 0
          ? `<div class="card"><div class="empty-state"><div class="empty-state-title">Pronunciation notebook is empty</div><p class="empty-state-desc">Log tricky words, IPA phonetics, common stress errors, and Cambridge/Oxford audio references.</p></div></div>`
          : `<div class="card"><div class="record-list">
               ${rows
                 .map(
                   (r) => `
                   <div class="record-row">
                     <div class="record-main">
                       <div class="record-title">${esc(r.word)} <span class="text-xs text-mono text-muted">${esc(r.phonetic || '')}</span></div>
                       <div class="record-sub">${esc(r.commonMistake || r.practiceNotes || 'Review scheduled')} • ${esc(r.reviewDate || '')}</div>
                     </div>
                     <div style="display:flex; gap:6px; align-items:center;">
                       ${r.resourceUrl ? `<a class="btn btn-secondary" href="${esc(r.resourceUrl)}" target="_blank" rel="noopener noreferrer">Ref</a>` : ''}
                       <button type="button" class="btn-icon" data-pr-edit="${esc(r.id)}"><i data-lucide="pencil"></i></button>
                       <button type="button" class="btn-icon" data-pr-del="${esc(r.id)}"><i data-lucide="trash-2"></i></button>
                     </div>
                   </div>
                 `
                 )
                 .join('')}
             </div></div>`
      }
    `;

    container.querySelector('#btn-add-pron').addEventListener('click', () => openPronunciationModal(null));
    container.querySelectorAll('[data-pr-edit]').forEach((b) => {
      b.addEventListener('click', () => {
        const r = rows.find((x) => x.id === b.dataset.prEdit);
        if (r) openPronunciationModal(r);
      });
    });
    container.querySelectorAll('[data-pr-del]').forEach((b) => {
      b.addEventListener('click', () => {
        const r = rows.find((x) => x.id === b.dataset.prDel);
        if (!r) return;
        PersonalOS.components.modal.confirm({
          title: 'Delete Entry?',
          message: `Remove "${r.word}"?`,
          confirmLabel: 'Delete',
          danger: true,
          onConfirm: async () => PersonalOS.core.db.softDelete('EnglishPronunciation', r.id)
        });
      });
    });
    if (root.lucide) root.lucide.createIcons();
  }

  PersonalOS.modules.pronunciation = { render, openPronunciationModal };
})(typeof window !== 'undefined' ? window : globalThis);
