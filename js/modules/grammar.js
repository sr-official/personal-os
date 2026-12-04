/* Personal OS — English Grammar Management Module (Milestone 4) */
(function (root) {
  'use strict';

  const PersonalOS = (root.PersonalOS = root.PersonalOS || {});
  PersonalOS.modules = PersonalOS.modules || {};

  const state = { level: 'All' };

  function openGrammarModal(existing = null) {
    const esc = PersonalOS.utils.escapeHtml;
    const today = PersonalOS.utils.date.getISODateToday();
    const g = existing || {
      topicName: '',
      level: 'Beginner',
      explanation: '',
      rules: '',
      examples: '',
      commonMistakes: '',
      practiceExercises: '',
      status: 'In Progress',
      assessmentScore: '',
      revisionDate: today
    };

    PersonalOS.components.modal.open({
      title: existing ? 'Edit Grammar Topic' : 'Add Grammar Topic',
      maxWidth: '600px',
      bodyHtml: `
        <form id="grammar-form">
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="gr-topic">Topic Name</label>
              <input class="form-input" id="gr-topic" type="text" required value="${esc(g.topicName)}" placeholder="e.g., Conditionals (Zero to Third)" />
            </div>
            <div class="form-group">
              <label class="form-label" for="gr-level">Level</label>
              <select class="form-select" id="gr-level">
                ${['Beginner', 'Intermediate', 'Advanced'].map((l) => `<option value="${l}" ${g.level === l ? 'selected' : ''}>${l}</option>`).join('')}
              </select>
            </div>
          </div>
          <div class="form-group">
            <label class="form-label" for="gr-exp">Explanation &amp; Rules</label>
            <textarea class="form-textarea" id="gr-exp" placeholder="Core rules and sentence patterns...">${esc(g.explanation || g.rules || '')}</textarea>
          </div>
          <div class="form-group">
            <label class="form-label" for="gr-ex">Examples</label>
            <textarea class="form-textarea" id="gr-ex" placeholder="Correct example sentences...">${esc(g.examples || '')}</textarea>
          </div>
          <div class="form-group">
            <label class="form-label" for="gr-mis">Common Mistakes &amp; Corrections</label>
            <textarea class="form-textarea" id="gr-mis" placeholder="Record personal mistakes and corrected versions...">${esc(g.commonMistakes || '')}</textarea>
          </div>
          <div class="form-group">
            <label class="form-label" for="gr-prac">Custom Practice Exercises</label>
            <textarea class="form-textarea" id="gr-prac" placeholder="Fill-in-the-blanks or transformation exercises...">${esc(g.practiceExercises || '')}</textarea>
          </div>
          <div class="form-row">
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label" for="gr-status">Status</label>
              <select class="form-select" id="gr-status">
                ${['Not Started', 'In Progress', 'Completed'].map((s) => `<option value="${s}" ${g.status === s ? 'selected' : ''}>${s}</option>`).join('')}
              </select>
            </div>
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label" for="gr-score">Assessment Score (%) &amp; Revision</label>
              <input class="form-input" id="gr-score" type="number" min="0" max="100" value="${esc(g.assessmentScore)}" placeholder="e.g., 85" />
            </div>
          </div>
        </form>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" id="gr-cancel">Cancel</button>
        <button type="submit" form="grammar-form" class="btn btn-primary">${existing ? 'Update Topic' : 'Save Topic'}</button>
      `,
      onMount: (el, close) => {
        el.querySelector('#gr-cancel').addEventListener('click', close);
        el.querySelector('#grammar-form').addEventListener('submit', async (e) => {
          e.preventDefault();
          const topicName = PersonalOS.utils.sanitizeText(el.querySelector('#gr-topic').value, 180);
          if (!topicName) return;
          const payload = {
            topicName,
            level: el.querySelector('#gr-level').value,
            explanation: PersonalOS.utils.sanitizeText(el.querySelector('#gr-exp').value, 2000),
            examples: PersonalOS.utils.sanitizeText(el.querySelector('#gr-ex').value, 1500),
            commonMistakes: PersonalOS.utils.sanitizeText(el.querySelector('#gr-mis').value, 1500),
            practiceExercises: PersonalOS.utils.sanitizeText(el.querySelector('#gr-prac').value, 1500),
            status: el.querySelector('#gr-status').value,
            assessmentScore: el.querySelector('#gr-score').value ? Number(el.querySelector('#gr-score').value) : null,
            revisionDate: today
          };
          if (existing) {
            await PersonalOS.core.db.update('EnglishGrammar', existing.id, payload);
            PersonalOS.components.toast.show('Grammar topic updated.', 'success');
          } else {
            await PersonalOS.core.db.create('EnglishGrammar', payload);
            PersonalOS.components.toast.show('Grammar topic saved.', 'success');
          }
          close();
        });
      }
    });
  }

  async function render(container) {
    const esc = PersonalOS.utils.escapeHtml;
    const topics = await PersonalOS.core.db.getAll('EnglishGrammar');
    const filtered = state.level === 'All' ? topics : topics.filter((t) => t.level === state.level);

    container.innerHTML = `
      <div class="filter-toolbar">
        <div class="tab-bar">
          ${['All', 'Beginner', 'Intermediate', 'Advanced'].map((lvl) => `<button type="button" class="tab-btn ${state.level === lvl ? 'active' : ''}" data-gr-lvl="${lvl}">${lvl}</button>`).join('')}
        </div>
        <button type="button" class="btn btn-primary" id="btn-add-grammar">+ Add Grammar Topic</button>
      </div>

      ${
        filtered.length === 0
          ? `<div class="card"><div class="empty-state"><div class="empty-state-title">No grammar topics logged</div><p class="empty-state-desc">Track Beginner, Intermediate, and Advanced grammar rules, mistakes &amp; corrections, and custom practice exercises.</p></div></div>`
          : `<div class="projects-grid">
               ${filtered
                 .map(
                   (t) => `
                   <div class="project-card">
                     <div class="project-card-top">
                       <div>
                         <div style="font-weight:600;">${esc(t.topicName)}</div>
                         <div class="module-meta" style="margin-top:4px;">
                           <span class="badge badge-english">${esc(t.level)}</span>
                           <span class="badge ${t.status === 'Completed' ? 'badge-success' : 'badge-neutral'}">${esc(t.status)}</span>
                           ${t.assessmentScore !== null && t.assessmentScore !== undefined ? `<span class="badge badge-primary">Score: ${t.assessmentScore}%</span>` : ''}
                         </div>
                       </div>
                       <div style="display:flex; gap:4px;">
                         <button type="button" class="btn-icon" data-gr-edit="${esc(t.id)}"><i data-lucide="pencil"></i></button>
                         <button type="button" class="btn-icon" data-gr-del="${esc(t.id)}"><i data-lucide="trash-2"></i></button>
                       </div>
                     </div>
                     <p class="text-xs text-secondary">${esc(t.explanation || 'No notes yet.')}</p>
                     ${t.commonMistakes ? `<div class="text-xs" style="color:var(--status-warning);"><strong>Mistakes:</strong> ${esc(t.commonMistakes)}</div>` : ''}
                   </div>
                 `
                 )
                 .join('')}
             </div>`
      }
    `;

    container.querySelector('#btn-add-grammar').addEventListener('click', () => openGrammarModal(null));
    container.querySelectorAll('[data-gr-lvl]').forEach((b) => {
      b.addEventListener('click', () => { state.level = b.dataset.grLvl; render(container); });
    });
    container.querySelectorAll('[data-gr-edit]').forEach((b) => {
      b.addEventListener('click', () => {
        const t = topics.find((x) => x.id === b.dataset.grEdit);
        if (t) openGrammarModal(t);
      });
    });
    container.querySelectorAll('[data-gr-del]').forEach((b) => {
      b.addEventListener('click', () => {
        const t = topics.find((x) => x.id === b.dataset.grDel);
        if (!t) return;
        PersonalOS.components.modal.confirm({
          title: 'Delete Grammar Topic?',
          message: `Remove "${t.topicName}"?`,
          confirmLabel: 'Delete',
          danger: true,
          onConfirm: async () => PersonalOS.core.db.softDelete('EnglishGrammar', t.id)
        });
      });
    });
    if (root.lucide) root.lucide.createIcons();
  }

  PersonalOS.modules.grammar = { render, openGrammarModal };
})(typeof window !== 'undefined' ? window : globalThis);
