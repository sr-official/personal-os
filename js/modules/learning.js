/* Personal OS — Learning & Skill Development Module (Milestone 4) */
(function (root) {
  'use strict';

  const PersonalOS = (root.PersonalOS = root.PersonalOS || {});
  PersonalOS.modules = PersonalOS.modules || {};

  function openSkillModal(existing = null) {
    const esc = PersonalOS.utils.escapeHtml;
    const s = existing || {
      skillName: PersonalOS.CONFIG.SKILL_AREAS[0],
      category: 'HRM & Career',
      status: 'In Progress',
      progress: 0,
      studyHours: 0,
      resources: '',
      milestones: '',
      certificateUrl: ''
    };

    PersonalOS.components.modal.open({
      title: existing ? 'Edit Skill Record' : 'Add Skill / Learning Track',
      maxWidth: '540px',
      bodyHtml: `
        <form id="skill-form">
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="sk-name">Skill / Topic</label>
              <input class="form-input" id="sk-name" list="skill-presets" type="text" required value="${esc(s.skillName)}" />
              <datalist id="skill-presets">
                ${PersonalOS.CONFIG.SKILL_AREAS.map((a) => `<option value="${esc(a)}"></option>`).join('')}
              </datalist>
            </div>
            <div class="form-group">
              <label class="form-label" for="sk-status">Status</label>
              <select class="form-select" id="sk-status">
                ${['Not Started', 'In Progress', 'Completed'].map((st) => `<option value="${st}" ${s.status === st ? 'selected' : ''}>${st}</option>`).join('')}
              </select>
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="sk-hours">Study Hours Logged</label>
              <input class="form-input" id="sk-hours" type="number" step="0.5" min="0" value="${Number(s.studyHours || 0)}" />
            </div>
            <div class="form-group">
              <label class="form-label" for="sk-prog">Progress (%)</label>
              <input class="form-input" id="sk-prog" type="number" min="0" max="100" value="${Number(s.progress || 0)}" />
            </div>
          </div>
          <div class="form-group">
            <label class="form-label" for="sk-res">Learning Resources / Courses</label>
            <textarea class="form-textarea" id="sk-res" placeholder="Books, Coursera/YouTube links, university notes...">${esc(s.resources || '')}</textarea>
          </div>
          <div class="form-group">
            <label class="form-label" for="sk-ms">Milestones</label>
            <input class="form-input" id="sk-ms" type="text" value="${esc(s.milestones || '')}" placeholder="e.g., Build HR Attrition Dashboard in Power BI" />
          </div>
          <div class="form-group" style="margin-bottom:0;">
            <label class="form-label" for="sk-cert">Certificate Link (Optional)</label>
            <input class="form-input" id="sk-cert" type="url" value="${esc(s.certificateUrl || '')}" placeholder="https://..." />
          </div>
        </form>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" id="sk-cancel">Cancel</button>
        <button type="submit" form="skill-form" class="btn btn-primary">${existing ? 'Update' : 'Save Skill'}</button>
      `,
      onMount: (el, close) => {
        el.querySelector('#sk-cancel').addEventListener('click', close);
        el.querySelector('#skill-form').addEventListener('submit', async (e) => {
          e.preventDefault();
          const urlRaw = el.querySelector('#sk-cert').value.trim();
          const payload = {
            skillName: PersonalOS.utils.sanitizeText(el.querySelector('#sk-name').value, 140),
            status: el.querySelector('#sk-status').value,
            studyHours: Math.max(0, Number(el.querySelector('#sk-hours').value || 0)),
            progress: Math.max(0, Math.min(100, Number(el.querySelector('#sk-prog').value || 0))),
            resources: PersonalOS.utils.sanitizeText(el.querySelector('#sk-res').value, 1500),
            milestones: PersonalOS.utils.sanitizeText(el.querySelector('#sk-ms').value, 400),
            certificateUrl: PersonalOS.utils.isValidUrl(urlRaw) ? urlRaw : ''
          };
          if (existing) await PersonalOS.core.db.update('Learning', existing.id, payload);
          else await PersonalOS.core.db.create('Learning', payload);
          PersonalOS.components.toast.show('Skill record saved.', 'success');
          close();
        });
      }
    });
  }

  async function render(container) {
    const esc = PersonalOS.utils.escapeHtml;
    const skills = await PersonalOS.core.db.getAll('Learning');
    const totalHours = skills.reduce((sum, s) => sum + Number(s.studyHours || 0), 0);

    container.innerHTML = `
      <div class="module-header">
        <div>
          <h1 class="page-title">Learning &amp; Skill Development</h1>
          <div class="module-meta">
            <span class="badge badge-neutral">${skills.length} skills tracked</span>
            <span class="badge badge-primary">${totalHours.toFixed(1)}h total study time</span>
            <span class="badge badge-success">${skills.filter((s) => s.certificateUrl).length} certificates</span>
          </div>
        </div>
        <div class="hero-actions">
          <button type="button" class="btn btn-secondary" id="lrn-open-eng"><i data-lucide="languages"></i><span>English Centre</span></button>
          <button type="button" class="btn btn-primary" id="btn-new-skill"><i data-lucide="plus"></i><span>Add Skill</span></button>
        </div>
      </div>

      ${
        skills.length === 0
          ? `<div class="card"><div class="empty-state"><div class="empty-state-icon"><i data-lucide="graduation-cap"></i></div><div class="empty-state-title">No professional skills tracked yet</div><p class="empty-state-desc">Track HRM, Recruitment, Labour Law, Excel, Power BI, Research Methodology, Leadership, and certificates.</p></div></div>`
          : `<div class="projects-grid">
               ${skills.map((s) => `
                 <div class="project-card">
                   <div class="project-card-top">
                     <div>
                       <div style="font-weight:600;">${esc(s.skillName)}</div>
                       <div class="text-xs text-muted">${s.studyHours || 0}h logged • ${esc(s.status)}</div>
                     </div>
                     <div style="display:flex; gap:4px;">
                       <button type="button" class="btn-icon" data-sk-edit="${esc(s.id)}"><i data-lucide="pencil"></i></button>
                       <button type="button" class="btn-icon" data-sk-del="${esc(s.id)}"><i data-lucide="trash-2"></i></button>
                     </div>
                   </div>
                   ${s.milestones ? `<div class="text-xs text-secondary">Milestone: ${esc(s.milestones)}</div>` : ''}
                   <div>
                     <div style="display:flex; justify-content:space-between; font-size:11px; margin-bottom:4px;">
                       <span class="text-muted">Progress</span><strong>${Number(s.progress || 0)}%</strong>
                     </div>
                     <div class="progress-track"><div class="progress-fill" style="width:${Number(s.progress || 0)}%"></div></div>
                   </div>
                   ${s.certificateUrl ? `<a class="btn btn-secondary" href="${esc(s.certificateUrl)}" target="_blank" rel="noopener noreferrer">View Certificate</a>` : ''}
                 </div>
               `).join('')}
             </div>`
      }
    `;

    container.querySelector('#lrn-open-eng').addEventListener('click', () => PersonalOS.router.navigate('english'));
    container.querySelector('#btn-new-skill').addEventListener('click', () => openSkillModal(null));
    container.querySelectorAll('[data-sk-edit]').forEach((b) => {
      b.addEventListener('click', () => {
        const s = skills.find((x) => x.id === b.dataset.skEdit);
        if (s) openSkillModal(s);
      });
    });
    container.querySelectorAll('[data-sk-del]').forEach((b) => {
      b.addEventListener('click', () => {
        const s = skills.find((x) => x.id === b.dataset.skDel);
        if (!s) return;
        PersonalOS.components.modal.confirm({
          title: 'Delete Skill?',
          message: `Remove "${s.skillName}"?`,
          confirmLabel: 'Delete',
          danger: true,
          onConfirm: async () => PersonalOS.core.db.softDelete('Learning', s.id)
        });
      });
    });
    if (root.lucide) root.lucide.createIcons();
  }

  PersonalOS.modules.learning = { render, openSkillModal };
})(typeof window !== 'undefined' ? window : globalThis);
