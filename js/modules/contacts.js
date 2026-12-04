/* Personal OS — Contacts & Networking CRM Module (Milestone 4) */
(function (root) {
  'use strict';

  const PersonalOS = (root.PersonalOS = root.PersonalOS || {});
  PersonalOS.modules = PersonalOS.modules || {};

  const state = { search: '', relationship: 'All' };

  function openContactModal(existing = null) {
    const esc = PersonalOS.utils.escapeHtml;
    const c = existing || {
      name: '',
      designation: '',
      organization: '',
      contactInfo: '',
      relationship: 'Mentor / Faculty',
      lastCommunication: '',
      followUpDate: '',
      collaboration: '',
      notes: ''
    };

    PersonalOS.components.modal.open({
      title: existing ? 'Edit Contact' : 'Add Networking Contact',
      maxWidth: '560px',
      bodyHtml: `
        <form id="contact-form">
          <div class="form-row">
            <div class="form-group"><label class="form-label" for="cf-name">Full Name</label><input class="form-input" id="cf-name" type="text" required value="${esc(c.name)}" /></div>
            <div class="form-group"><label class="form-label" for="cf-desig">Designation</label><input class="form-input" id="cf-desig" type="text" value="${esc(c.designation || '')}" placeholder="HR Manager / Faculty / Sponsor" /></div>
          </div>
          <div class="form-row">
            <div class="form-group"><label class="form-label" for="cf-org">Organization</label><input class="form-input" id="cf-org" type="text" value="${esc(c.organization || '')}" /></div>
            <div class="form-group">
              <label class="form-label" for="cf-rel">Relationship Category</label>
              <select class="form-select" id="cf-rel">
                ${['Mentor / Faculty', 'HR Professional', 'Sponsor / Partner', 'Club / Student Leader', 'Alumni', 'Personal Network'].map((r) => `<option value="${r}" ${c.relationship === r ? 'selected' : ''}>${r}</option>`).join('')}
              </select>
            </div>
          </div>
          <div class="form-group"><label class="form-label" for="cf-info">Email / Phone / LinkedIn</label><input class="form-input" id="cf-info" type="text" value="${esc(c.contactInfo || '')}" placeholder="email@domain.com • +880..." /></div>
          <div class="form-row">
            <div class="form-group"><label class="form-label" for="cf-last">Last Communication</label><input class="form-input" id="cf-last" type="date" value="${esc(c.lastCommunication || '')}" /></div>
            <div class="form-group"><label class="form-label" for="cf-fu">Follow-Up Date</label><input class="form-input" id="cf-fu" type="date" value="${esc(c.followUpDate || '')}" /></div>
          </div>
          <div class="form-group" style="margin-bottom:0;"><label class="form-label" for="cf-notes">Collaboration Opportunities &amp; Notes</label><textarea class="form-textarea" id="cf-notes">${esc(c.notes || '')}</textarea></div>
        </form>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" id="cf-cancel">Cancel</button>
        <button type="submit" form="contact-form" class="btn btn-primary">${existing ? 'Update' : 'Save Contact'}</button>
      `,
      onMount: (el, close) => {
        el.querySelector('#cf-cancel').addEventListener('click', close);
        el.querySelector('#contact-form').addEventListener('submit', async (e) => {
          e.preventDefault();
          const payload = {
            name: PersonalOS.utils.sanitizeText(el.querySelector('#cf-name').value, 140),
            designation: PersonalOS.utils.sanitizeText(el.querySelector('#cf-desig').value, 140),
            organization: PersonalOS.utils.sanitizeText(el.querySelector('#cf-org').value, 140),
            relationship: el.querySelector('#cf-rel').value,
            contactInfo: PersonalOS.utils.sanitizeText(el.querySelector('#cf-info').value, 220),
            lastCommunication: el.querySelector('#cf-last').value || null,
            followUpDate: el.querySelector('#cf-fu').value || null,
            notes: PersonalOS.utils.sanitizeText(el.querySelector('#cf-notes').value, 1500)
          };
          if (existing) await PersonalOS.core.db.update('Contacts', existing.id, payload);
          else await PersonalOS.core.db.create('Contacts', payload);
          PersonalOS.components.toast.show('Contact saved.', 'success');
          close();
        });
      }
    });
  }

  async function render(container) {
    const esc = PersonalOS.utils.escapeHtml;
    const contacts = await PersonalOS.core.db.getAll('Contacts');
    const q = state.search.trim().toLowerCase();
    const filtered = contacts.filter((c) => {
      if (state.relationship !== 'All' && c.relationship !== state.relationship) return false;
      if (q && !`${c.name} ${c.designation || ''} ${c.organization || ''} ${c.notes || ''}`.toLowerCase().includes(q)) return false;
      return true;
    });

    container.innerHTML = `
      <div class="module-header">
        <div>
          <h1 class="page-title">Contacts &amp; Networking CRM</h1>
          <div class="module-meta"><span class="badge badge-neutral">${contacts.length} contacts</span></div>
        </div>
        <button type="button" class="btn btn-primary" id="btn-new-contact"><i data-lucide="plus"></i><span>Add Contact</span></button>
      </div>

      <div class="filter-toolbar">
        <div class="filter-controls">
          <input class="filter-input" id="ct-search" type="text" placeholder="Search name, org, role..." value="${esc(state.search)}" />
          <select class="filter-select" id="ct-rel">
            <option value="All">All Relationships</option>
            ${['Mentor / Faculty', 'HR Professional', 'Sponsor / Partner', 'Club / Student Leader', 'Alumni', 'Personal Network'].map((r) => `<option value="${r}" ${state.relationship === r ? 'selected' : ''}>${r}</option>`).join('')}
          </select>
        </div>
      </div>

      ${
        filtered.length === 0
          ? `<div class="card"><div class="empty-state"><div class="empty-state-icon"><i data-lucide="users"></i></div><div class="empty-state-title">No contacts recorded</div><p class="empty-state-desc">Track HR mentors, sponsors, faculty, alumni, and follow-up dates in one CRM.</p></div></div>`
          : `<div class="card"><div class="record-list">
               ${filtered.map((c) => `
                 <div class="record-row">
                   <div class="record-main">
                     <div class="record-title">${esc(c.name)} <span class="badge badge-primary">${esc(c.relationship)}</span></div>
                     <div class="record-sub">${esc(c.designation || '')}${c.organization ? ` at ${esc(c.organization)}` : ''}${c.contactInfo ? ` • ${esc(c.contactInfo)}` : ''}${c.followUpDate ? ` • Follow-up: ${esc(c.followUpDate)}` : ''}</div>
                   </div>
                   <div style="display:flex; gap:4px;">
                     <button type="button" class="btn-icon" data-ct-edit="${esc(c.id)}"><i data-lucide="pencil"></i></button>
                     <button type="button" class="btn-icon" data-ct-del="${esc(c.id)}"><i data-lucide="trash-2"></i></button>
                   </div>
                 </div>
               `).join('')}
             </div></div>`
      }
    `;

    container.querySelector('#btn-new-contact').addEventListener('click', () => openContactModal(null));
    container.querySelector('#ct-search').addEventListener('input', (e) => {
      state.search = e.target.value;
      render(container);
      const el = container.querySelector('#ct-search');
      if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); }
    });
    container.querySelector('#ct-rel').addEventListener('change', (e) => { state.relationship = e.target.value; render(container); });
    container.querySelectorAll('[data-ct-edit]').forEach((b) => {
      b.addEventListener('click', () => {
        const c = contacts.find((x) => x.id === b.dataset.ctEdit);
        if (c) openContactModal(c);
      });
    });
    container.querySelectorAll('[data-ct-del]').forEach((b) => {
      b.addEventListener('click', () => {
        const c = contacts.find((x) => x.id === b.dataset.ctDel);
        if (!c) return;
        PersonalOS.components.modal.confirm({
          title: 'Delete Contact?',
          message: `Remove "${c.name}"?`,
          confirmLabel: 'Delete',
          danger: true,
          onConfirm: async () => PersonalOS.core.db.softDelete('Contacts', c.id)
        });
      });
    });
    if (root.lucide) root.lucide.createIcons();
  }

  PersonalOS.modules.contacts = { render, openContactModal };
})(typeof window !== 'undefined' ? window : globalThis);
