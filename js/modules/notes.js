/* Personal OS — Notes & Knowledge Management Module (Milestone 4) */
(function (root) {
  'use strict';

  const PersonalOS = (root.PersonalOS = root.PersonalOS || {});
  PersonalOS.modules = PersonalOS.modules || {};

  const state = { search: '', category: 'All' };

  function openNoteModal(existing = null) {
    const esc = PersonalOS.utils.escapeHtml;
    const n = existing || {
      title: '',
      category: PersonalOS.CONFIG.NOTE_CATEGORIES[0],
      tags: [],
      content: ''
    };

    PersonalOS.components.modal.open({
      title: existing ? 'Edit Note' : 'New Knowledge Note',
      maxWidth: '600px',
      bodyHtml: `
        <form id="note-form">
          <div class="form-group">
            <label class="form-label" for="nf-title">Title</label>
            <input class="form-input" id="nf-title" type="text" required value="${esc(n.title)}" placeholder="e.g., Labour Law Compliance Notes" />
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="nf-cat">Category</label>
              <select class="form-select" id="nf-cat">
                ${PersonalOS.CONFIG.NOTE_CATEGORIES.map((c) => `<option value="${esc(c)}" ${n.category === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label" for="nf-tags">Tags (comma-separated)</label>
              <input class="form-input" id="nf-tags" type="text" value="${esc((n.tags || []).join(', '))}" placeholder="hrm, meeting, reflection" />
            </div>
          </div>
          <div class="form-group" style="margin-bottom:0;">
            <label class="form-label" for="nf-body">Note Content</label>
            <textarea class="form-textarea" id="nf-body" style="min-height:160px;" placeholder="Write detailed notes...">${esc(n.content || '')}</textarea>
          </div>
        </form>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" id="nf-cancel">Cancel</button>
        <button type="submit" form="note-form" class="btn btn-primary">${existing ? 'Update Note' : 'Save Note'}</button>
      `,
      onMount: (el, close) => {
        el.querySelector('#nf-cancel').addEventListener('click', close);
        el.querySelector('#note-form').addEventListener('submit', async (e) => {
          e.preventDefault();
          const title = PersonalOS.utils.sanitizeText(el.querySelector('#nf-title').value, 220);
          if (!title) return;
          const tags = el.querySelector('#nf-tags').value.split(',').map((t) => PersonalOS.utils.sanitizeText(t, 40)).filter(Boolean);
          const payload = {
            title,
            category: el.querySelector('#nf-cat').value,
            tags,
            content: el.querySelector('#nf-body').value.trim()
          };
          if (existing) await PersonalOS.core.db.update('Notes', existing.id, payload);
          else await PersonalOS.core.db.create('Notes', payload);
          PersonalOS.components.toast.show('Note saved.', 'success');
          close();
        });
      }
    });
  }

  async function render(container) {
    const esc = PersonalOS.utils.escapeHtml;
    const notes = await PersonalOS.core.db.getAll('Notes');
    const q = state.search.trim().toLowerCase();
    const filtered = notes.filter((n) => {
      if (state.category !== 'All' && n.category !== state.category) return false;
      if (q && !`${n.title} ${n.content || ''} ${(n.tags || []).join(' ')} ${n.category || ''}`.toLowerCase().includes(q)) return false;
      return true;
    });

    container.innerHTML = `
      <div class="module-header">
        <div>
          <h1 class="page-title">Notes &amp; Knowledge Management</h1>
          <div class="module-meta"><span class="badge badge-neutral">${notes.length} notes indexed</span></div>
        </div>
        <button type="button" class="btn btn-primary" id="btn-new-note"><i data-lucide="plus"></i><span>New Note</span></button>
      </div>

      <div class="filter-toolbar">
        <div class="filter-controls">
          <input class="filter-input" id="nt-search" type="text" placeholder="Full-text search notes &amp; tags..." value="${esc(state.search)}" />
          <select class="filter-select" id="nt-cat">
            <option value="All">All Categories</option>
            ${PersonalOS.CONFIG.NOTE_CATEGORIES.map((c) => `<option value="${esc(c)}" ${state.category === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}
          </select>
        </div>
      </div>

      ${
        filtered.length === 0
          ? `<div class="card"><div class="empty-state"><div class="empty-state-icon"><i data-lucide="file-text"></i></div><div class="empty-state-title">No matching notes</div><p class="empty-state-desc">Capture academic notes, meeting minutes, leadership lessons, and research ideas with full-text search.</p></div></div>`
          : `<div class="projects-grid">
               ${filtered.map((n) => `
                 <div class="project-card">
                   <div class="project-card-top">
                     <div>
                       <div style="font-weight:600;">${esc(n.title)}</div>
                       <div class="text-xs text-muted">${esc(n.category || 'General')} • ${esc(PersonalOS.utils.date.formatShortDate(n.updatedAt))}</div>
                     </div>
                     <div style="display:flex; gap:4px;">
                       <button type="button" class="btn-icon" data-nt-edit="${esc(n.id)}"><i data-lucide="pencil"></i></button>
                       <button type="button" class="btn-icon" data-nt-del="${esc(n.id)}"><i data-lucide="trash-2"></i></button>
                     </div>
                   </div>
                   <p class="text-xs text-secondary" style="white-space:pre-line; max-height:96px; overflow:hidden;">${esc(n.content || '')}</p>
                   ${(n.tags || []).length ? `<div style="display:flex; gap:4px; flex-wrap:wrap; margin-top:auto;">${n.tags.map((t) => `<span class="badge badge-neutral">#${esc(t)}</span>`).join('')}</div>` : ''}
                 </div>
               `).join('')}
             </div>`
      }
    `;

    container.querySelector('#btn-new-note').addEventListener('click', () => openNoteModal(null));
    container.querySelector('#nt-search').addEventListener('input', (e) => {
      state.search = e.target.value;
      render(container);
      const el = container.querySelector('#nt-search');
      if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); }
    });
    container.querySelector('#nt-cat').addEventListener('change', (e) => { state.category = e.target.value; render(container); });
    container.querySelectorAll('[data-nt-edit]').forEach((b) => {
      b.addEventListener('click', () => {
        const n = notes.find((x) => x.id === b.dataset.ntEdit);
        if (n) openNoteModal(n);
      });
    });
    container.querySelectorAll('[data-nt-del]').forEach((b) => {
      b.addEventListener('click', () => {
        const n = notes.find((x) => x.id === b.dataset.ntDel);
        if (!n) return;
        PersonalOS.components.modal.confirm({
          title: 'Delete Note?',
          message: `Remove "${n.title}"?`,
          confirmLabel: 'Delete',
          danger: true,
          onConfirm: async () => PersonalOS.core.db.softDelete('Notes', n.id)
        });
      });
    });
    if (root.lucide) root.lucide.createIcons();
  }

  PersonalOS.modules.notes = { render, openNoteModal };
})(typeof window !== 'undefined' ? window : globalThis);
