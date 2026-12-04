/* Personal OS — English Speaking Practice Tracker (Milestone 4) */
(function (root) {
  'use strict';

  const PersonalOS = (root.PersonalOS = root.PersonalOS || {});
  PersonalOS.modules = PersonalOS.modules || {};

  const PROMPTS = [
    'Introduce your academic background in HRM and explain why people analytics interests you.',
    'Describe a leadership challenge you managed as a university club president.',
    'IELTS Part 2: Describe a skill you learned outside the classroom that helped your personal growth.',
    'Discuss how organizations in Bangladesh can improve employee retention and workplace culture.',
    'IELTS Part 3: Do you think international education changes how young leaders approach local problems?',
    'Explain a project you coordinated from planning to post-event evaluation in two minutes.'
  ];

  function openSpeakingModal(existing = null, defaultTopic = '') {
    const esc = PersonalOS.utils.escapeHtml;
    const today = PersonalOS.utils.date.getISODateToday();
    const s = existing || {
      topic: defaultTopic,
      category: PersonalOS.CONFIG.SPEAKING_CATEGORIES[0],
      date: today,
      durationMinutes: 20,
      confidenceRating: 3,
      fluencyRating: 3,
      pronunciationNotes: '',
      grammarNotes: '',
      vocabNotes: '',
      recordingUrl: ''
    };

    PersonalOS.components.modal.open({
      title: existing ? 'Edit Speaking Session' : 'Log Speaking Practice Session',
      maxWidth: '580px',
      bodyHtml: `
        <form id="speaking-form">
          <div class="form-group">
            <label class="form-label" for="sp-topic">Speaking Topic / Prompt</label>
            <input class="form-input" id="sp-topic" type="text" required value="${esc(s.topic)}" placeholder="Topic spoken on..." />
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="sp-cat">Category</label>
              <select class="form-select" id="sp-cat">
                ${PersonalOS.CONFIG.SPEAKING_CATEGORIES.map((c) => `<option value="${esc(c)}" ${s.category === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label" for="sp-dur">Duration (Minutes)</label>
              <input class="form-input" id="sp-dur" type="number" min="1" max="300" value="${Number(s.durationMinutes || 20)}" />
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="sp-conf">Confidence Rating (1–5)</label>
              <input class="form-input" id="sp-conf" type="number" min="1" max="5" value="${Number(s.confidenceRating || 3)}" />
            </div>
            <div class="form-group">
              <label class="form-label" for="sp-flu">Fluency Self-Assessment (1–5)</label>
              <input class="form-input" id="sp-flu" type="number" min="1" max="5" value="${Number(s.fluencyRating || 3)}" />
            </div>
          </div>
          <div class="form-group">
            <label class="form-label" for="sp-url">External Audio Recording Link (Optional)</label>
            <input class="form-input" id="sp-url" type="url" value="${esc(s.recordingUrl || '')}" placeholder="https://drive.google.com/..." />
          </div>
          <div class="form-group">
            <label class="form-label" for="sp-pron">Pronunciation &amp; Delivery Notes (Self-Observed)</label>
            <textarea class="form-textarea" id="sp-pron" placeholder="Words to practice, pacing, pauses...">${esc(s.pronunciationNotes || '')}</textarea>
          </div>
          <div class="form-group" style="margin-bottom:0;">
            <label class="form-label" for="sp-notes">Grammar &amp; Vocabulary Usage Notes</label>
            <textarea class="form-textarea" id="sp-notes" placeholder="Errors noticed and stronger vocabulary to reuse...">${esc(s.grammarNotes || '')}</textarea>
          </div>
        </form>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" id="sp-cancel">Cancel</button>
        <button type="submit" form="speaking-form" class="btn btn-primary">${existing ? 'Update Session' : 'Log Session'}</button>
      `,
      onMount: (el, close) => {
        el.querySelector('#sp-cancel').addEventListener('click', close);
        el.querySelector('#speaking-form').addEventListener('submit', async (e) => {
          e.preventDefault();
          const topic = PersonalOS.utils.sanitizeText(el.querySelector('#sp-topic').value, 300);
          if (!topic) return;
          const urlRaw = el.querySelector('#sp-url').value.trim();
          const payload = {
            topic,
            category: el.querySelector('#sp-cat').value,
            date: existing ? existing.date : today,
            durationMinutes: Math.max(1, Number(el.querySelector('#sp-dur').value || 15)),
            confidenceRating: Math.max(1, Math.min(5, Number(el.querySelector('#sp-conf').value || 3))),
            fluencyRating: Math.max(1, Math.min(5, Number(el.querySelector('#sp-flu').value || 3))),
            recordingUrl: PersonalOS.utils.isValidUrl(urlRaw) ? urlRaw : '',
            pronunciationNotes: PersonalOS.utils.sanitizeText(el.querySelector('#sp-pron').value, 1000),
            grammarNotes: PersonalOS.utils.sanitizeText(el.querySelector('#sp-notes').value, 1000)
          };
          if (existing) await PersonalOS.core.db.update('EnglishSpeaking', existing.id, payload);
          else await PersonalOS.core.db.create('EnglishSpeaking', payload);
          PersonalOS.components.toast.show('Speaking session recorded.', 'success');
          close();
        });
      }
    });
  }

  async function render(container) {
    const esc = PersonalOS.utils.escapeHtml;
    const sessions = await PersonalOS.core.db.getAll('EnglishSpeaking');
    const totalMins = sessions.reduce((sum, s) => sum + Number(s.durationMinutes || 0), 0);

    container.innerHTML = `
      <div class="milestone-banner">
        <div>
          <div style="font-weight:600;">Random Speaking Prompt Generator</div>
          <p class="text-xs text-secondary" id="sp-random-prompt" style="margin-top:4px;">${esc(PROMPTS[0])}</p>
        </div>
        <div style="display:flex; gap:8px;">
          <button type="button" class="btn btn-secondary" id="sp-next-prompt">New Prompt</button>
          <button type="button" class="btn btn-primary" id="sp-practice-prompt">Log This Prompt</button>
        </div>
      </div>

      <div class="filter-toolbar">
        <span class="text-xs text-muted">${sessions.length} sessions logged • ${totalMins} total minutes (Self-assessed; external audio links supported)</span>
        <button type="button" class="btn btn-primary" id="btn-add-speaking">+ Log Speaking Session</button>
      </div>

      ${
        sessions.length === 0
          ? `<div class="card"><div class="empty-state"><div class="empty-state-title">No speaking sessions logged yet</div><p class="empty-state-desc">Track confidence and fluency ratings separately alongside pronunciation and grammar reflections.</p></div></div>`
          : `<div class="card"><div class="record-list">
               ${sessions
                 .map(
                   (s) => `
                   <div class="record-row">
                     <div class="record-main">
                       <div class="record-title">${esc(s.topic)}</div>
                       <div class="record-sub">${esc(s.category)} • ${s.durationMinutes} min • Confidence ${s.confidenceRating}/5 • Fluency ${s.fluencyRating}/5 • ${esc(s.date)}</div>
                     </div>
                     <div style="display:flex; gap:6px; align-items:center;">
                       ${s.recordingUrl ? `<a class="btn btn-secondary" href="${esc(s.recordingUrl)}" target="_blank" rel="noopener noreferrer">Audio</a>` : ''}
                       <button type="button" class="btn-icon" data-sp-edit="${esc(s.id)}"><i data-lucide="pencil"></i></button>
                       <button type="button" class="btn-icon" data-sp-del="${esc(s.id)}"><i data-lucide="trash-2"></i></button>
                     </div>
                   </div>
                 `
                 )
                 .join('')}
             </div></div>`
      }
    `;

    let promptIdx = 0;
    container.querySelector('#sp-next-prompt').addEventListener('click', () => {
      promptIdx = (promptIdx + 1) % PROMPTS.length;
      container.querySelector('#sp-random-prompt').textContent = PROMPTS[promptIdx];
    });
    container.querySelector('#sp-practice-prompt').addEventListener('click', () => {
      openSpeakingModal(null, PROMPTS[promptIdx]);
    });
    container.querySelector('#btn-add-speaking').addEventListener('click', () => openSpeakingModal(null));
    container.querySelectorAll('[data-sp-edit]').forEach((b) => {
      b.addEventListener('click', () => {
        const s = sessions.find((x) => x.id === b.dataset.spEdit);
        if (s) openSpeakingModal(s);
      });
    });
    container.querySelectorAll('[data-sp-del]').forEach((b) => {
      b.addEventListener('click', () => {
        const s = sessions.find((x) => x.id === b.dataset.spDel);
        if (!s) return;
        PersonalOS.components.modal.confirm({
          title: 'Delete Speaking Log?',
          message: `Remove "${s.topic}"?`,
          confirmLabel: 'Delete',
          danger: true,
          onConfirm: async () => PersonalOS.core.db.softDelete('EnglishSpeaking', s.id)
        });
      });
    });
    if (root.lucide) root.lucide.createIcons();
  }

  PersonalOS.modules.speaking = { render, openSpeakingModal };
})(typeof window !== 'undefined' ? window : globalThis);
