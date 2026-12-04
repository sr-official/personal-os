/* Personal OS — Structured Module Shell for Milestones 2–6 */
(function (root) {
  'use strict';

  const PersonalOS = (root.PersonalOS = root.PersonalOS || {});
  PersonalOS.modules = PersonalOS.modules || {};

  async function renderModuleShell(container, navItem) {
    const esc = PersonalOS.utils.escapeHtml;
    const records = navItem.store ? await PersonalOS.core.db.getAll(navItem.store) : [];

    const qcTypeMap = {
      tasks: 'task',
      notes: 'note',
      ideas: 'idea',
      english: 'vocab'
    };
    const qcType = qcTypeMap[navItem.id] || 'task';

    container.innerHTML = `
      <div class="module-header">
        <div>
          <h1 class="page-title">${esc(navItem.label)}</h1>
          <div class="module-meta">
            <span class="badge badge-primary">Scheduled: Milestone ${navItem.milestone}</span>
            ${navItem.store ? `<span class="badge badge-neutral">IndexedDB Store: ${esc(navItem.store)} (${records.length} records)</span>` : ''}
          </div>
        </div>
        <div class="hero-actions">
          <button type="button" class="btn btn-primary" id="shell-qc-btn">
            <i data-lucide="plus"></i><span>Quick Capture</span>
          </button>
          <button type="button" class="btn btn-secondary" id="shell-back-btn">
            <i data-lucide="arrow-left"></i><span>Dashboard</span>
          </button>
        </div>
      </div>

      <div class="milestone-banner">
        <div>
          <div style="font-weight:600; font-size:0.9375rem;">Module Foundation Ready</div>
          <p class="text-xs text-muted" style="margin-top:3px;">${esc(navItem.desc)} Full CRUD workflows for this module are scheduled for Milestone ${navItem.milestone} per the phased roadmap.</p>
        </div>
        <span class="badge badge-success">Schema Provisioned</span>
      </div>

      <div class="card">
        <div class="card-header">
          <h2 class="card-title">Stored Records Preview ${navItem.store ? `(${esc(navItem.store)})` : ''}</h2>
          <span class="text-xs text-muted">${records.length} active</span>
        </div>
        ${
          records.length === 0
            ? `<div class="empty-state">
                 <div class="empty-state-icon"><i data-lucide="${esc(navItem.icon)}"></i></div>
                 <div class="empty-state-title">No records in ${esc(navItem.label)} yet</div>
                 <p class="empty-state-desc">The IndexedDB schema is live and ready. You can already capture items via Quick Capture and view them immediately.</p>
               </div>`
            : `<div class="record-list">
                ${records
                  .slice(0, 15)
                  .map(
                    (rec) => `
                    <div class="record-row">
                      <div class="record-main">
                        <div class="record-title">${esc(rec.title || rec.word || rec.name || rec.id)}</div>
                        <div class="record-sub">${esc(rec.category || rec.meaning || rec.status || 'Stored')} • Updated ${esc(PersonalOS.utils.date.formatDateTime(rec.updatedAt))}</div>
                      </div>
                      <span class="badge badge-neutral">v${rec.version || 1}</span>
                    </div>
                  `
                  )
                  .join('')}
              </div>`
        }
      </div>
    `;

    container.querySelector('#shell-qc-btn').addEventListener('click', () => {
      PersonalOS.components.quickCapture.open(qcType);
    });
    container.querySelector('#shell-back-btn').addEventListener('click', () => {
      PersonalOS.router.navigate('dashboard');
    });
  }

  PersonalOS.modules.moduleShell = { render: renderModuleShell };
})(typeof window !== 'undefined' ? window : globalThis);
