/* Personal OS — Document Library Module (Milestone 4) */
(function (root) {
  'use strict';

  const PersonalOS = (root.PersonalOS = root.PersonalOS || {});
  PersonalOS.modules = PersonalOS.modules || {};

  const state = { search: '', category: 'All' };

  function openDocModal(existing = null) {
    const esc = PersonalOS.utils.escapeHtml;
    const d = existing || {
      title: '',
      category: PersonalOS.CONFIG.DOCUMENT_CATEGORIES[0],
      url: '',
      tags: [],
      notes: ''
    };

    PersonalOS.components.modal.open({
      title: existing ? 'Edit Document Entry' : 'Add Document / Resource Link',
      maxWidth: '520px',
      bodyHtml: `
        <form id="doc-form">
          <div class="form-group"><label class="form-label" for="df-title">Document Title</label><input class="form-input" id="df-title" type="text" required value="${esc(d.title)}" placeholder="e.g., Md Saydur Rahman — HR CV (2026)" /></div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="df-cat">Category</label>
              <select class="form-select" id="df-cat">
                ${PersonalOS.CONFIG.DOCUMENT_CATEGORIES.map((c) => `<option value="${esc(c)}" ${d.category === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}
              </select>
            </div>
            <div class="form-group"><label class="form-label" for="df-tags">Tags</label><input class="form-input" id="df-tags" type="text" value="${esc((d.tags || []).join(', '))}" placeholder="cv, hrm, ielts" /></div>
          </div>
          <div class="form-group"><label class="form-label" for="df-url">Document / Drive / Web URL</label><input class="form-input" id="df-url" type="url" value="${esc(d.url || '')}" placeholder="https://drive.google.com/..." /></div>
          <div class="form-group" style="margin-bottom:0;"><label class="form-label" for="df-notes">Notes</label><textarea class="form-textarea" id="df-notes">${esc(d.notes || '')}</textarea></div>
        </form>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" id="df-cancel">Cancel</button>
        <button type="submit" form="doc-form" class="btn btn-primary">${existing ? 'Update' : 'Save Document'}</button>
      `,
      onMount: (el, close) => {
        el.querySelector('#df-cancel').addEventListener('click', close);
        el.querySelector('#doc-form').addEventListener('submit', async (e) => {
          e.preventDefault();
          const urlRaw = el.querySelector('#df-url').value.trim();
          const payload = {
            title: PersonalOS.utils.sanitizeText(el.querySelector('#df-title').value, 200),
            category: el.querySelector('#df-cat').value,
            url: PersonalOS.utils.isValidUrl(urlRaw) ? urlRaw : '',
            tags: el.querySelector('#df-tags').value.split(',').map((t) => PersonalOS.utils.sanitizeText(t, 40)).filter(Boolean),
            notes: PersonalOS.utils.sanitizeText(el.querySelector('#df-notes').value, 1000)
          };
          if (existing) await PersonalOS.core.db.update('Documents', existing.id, payload);
          else await PersonalOS.core.db.create('Documents', payload);
          PersonalOS.components.toast.show('Document saved to library.', 'success');
          close();
        });
      }
    });
  }

  async function render(container) {
    const esc = PersonalOS.utils.escapeHtml;
    const docs = await PersonalOS.core.db.getAll('Documents');
    const q = state.search.trim().toLowerCase();
    const filtered = docs.filter((d) => {
      if (state.category !== 'All' && d.category !== state.category) return false;
      if (q && !`${d.title} ${d.category} ${(d.tags || []).join(' ')} ${d.notes || ''}`.toLowerCase().includes(q)) return false;
      return true;
    });

    container.innerHTML = `
      <div class="module-header">
        <div>
          <h1 class="page-title">Document Library</h1>
          <div class="module-meta"><span class="badge badge-neutral">${docs.length} documents &amp; links</span></div>
        </div>
        <button type="button" class="btn btn-primary" id="btn-new-doc"><i data-lucide="plus"></i><span>Add Document</span></button>
      </div>

      <div class="filter-toolbar">
        <div class="filter-controls">
          <input class="filter-input" id="dc-search" type="text" placeholder="Search CVs, certificates, proposals..." value="${esc(state.search)}" />
          <select class="filter-select" id="dc-cat">
            <option value="All">All Categories</option>
            ${PersonalOS.CONFIG.DOCUMENT_CATEGORIES.map((c) => `<option value="${esc(c)}" ${state.category === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}
          </select>
        </div>
      </div>

      ${
        filtered.length === 0
          ? `<div class="card"><div class="empty-state"><div class="empty-state-icon"><i data-lucide="archive"></i></div><div class="empty-state-title">Document library is empty</div><p class="empty-state-desc">Organize links to CVs, certificates, proposals, research papers, English writing samples, and IELTS resources.</p></div></div>`
          : `<div class="card"><div class="record-list">
               ${filtered.map((d) => `
                 <div class="record-row">
                   <div class="record-main">
                     <div class="record-title">${esc(d.title)} <span class="badge badge-neutral">${esc(d.category)}</span></div>
                     <div class="record-sub">${esc(d.notes || 'Saved resource')} • Updated ${esc(PersonalOS.utils.date.formatShortDate(d.updatedAt))}</div>
                   </div>
                   <div style="display:flex; gap:6px; align-items:center;">
                     ${d.url ? `<a class="btn btn-secondary" href="${esc(d.url)}" target="_blank" rel="noopener noreferrer">Open</a>` : ''}
                     <button type="button" class="btn-icon" data-dc-edit="${esc(d.id)}"><i data-lucide="pencil"></i></button>
                     <button type="button" class="btn-icon" data-dc-del="${esc(d.id)}"><i data-lucide="trash-2"></i></button>
                   </div>
                 </div>
               `).join('')}
             </div></div>`
      }
    `;

    container.querySelector('#btn-new-doc').addEventListener('click', () => openDocModal(null));
    container.querySelector('#dc-search').addEventListener('input', (e) => {
      state.search = e.target.value;
      render(container);
      const el = container.querySelector('#dc-search');
      if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); }
    });
    container.querySelector('#dc-cat').addEventListener('change', (e) => { state.category = e.target.value; render(container); });
    container.querySelectorAll('[data-dc-edit]').forEach((b) => {
      b.addEventListener('click', () => {
        const d = docs.find((x) => x.id === b.dataset.dcEdit);
        if (d) openDocModal(d);
      });
    });
    container.querySelectorAll('[data-dc-del]').forEach((b) => {
      b.addEventListener('click', async () => PersonalOS.core.db.softDelete('Documents', b.dataset.dcDel));
    });
    if (root.lucide) root.lucide.createIcons();
  }

  PersonalOS.modules.documents = { render, openDocModal };
})(typeof window !== 'undefined' ? window : globalThis);
