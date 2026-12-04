/* Personal OS — Project Management & Milestones Module (Milestone 2) */
(function (root) {
  'use strict';

  const PersonalOS = (root.PersonalOS = root.PersonalOS || {});
  PersonalOS.modules = PersonalOS.modules || {};

  const state = {
    selectedProjectId: null,
    statusFilter: 'All',
    categoryFilter: 'All'
  };

  function computeProjectProgress(project, tasks, milestones) {
    const pTasks = tasks.filter((t) => t.projectId === project.id && t.status !== 'Cancelled');
    const pMilestones = milestones.filter((m) => m.projectId === project.id);
    const totalUnits = pTasks.length + pMilestones.length;
    if (totalUnits === 0) return Number(project.manualProgress || 0);
    const completedUnits =
      pTasks.filter((t) => t.status === 'Completed').length +
      pMilestones.filter((m) => m.status === 'Completed').length;
    return Math.round((completedUnits / totalUnits) * 100);
  }

  function openProjectModal(existing = null) {
    const esc = PersonalOS.utils.escapeHtml;
    const cfg = PersonalOS.CONFIG;
    const today = PersonalOS.utils.date.getISODateToday();
    const proj = existing || {
      name: '',
      description: '',
      category: cfg.CATEGORIES[0],
      startDate: today,
      targetDate: '',
      priority: 'High',
      status: 'Active',
      notes: ''
    };

    PersonalOS.components.modal.open({
      title: existing ? 'Edit Project' : 'Create Project',
      maxWidth: '560px',
      bodyHtml: `
        <form id="project-editor-form">
          <div class="form-group">
            <label class="form-label" for="pf-name">Project Name</label>
            <input class="form-input" id="pf-name" type="text" required value="${esc(proj.name)}" placeholder="e.g., Business Paradox 2027" />
          </div>
          <div class="form-group">
            <label class="form-label" for="pf-desc">Description</label>
            <textarea class="form-textarea" id="pf-desc" placeholder="Objectives, scope, and deliverables...">${esc(proj.description || '')}</textarea>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="pf-category">Category</label>
              <select class="form-select" id="pf-category">
                ${cfg.CATEGORIES.map((c) => `<option value="${esc(c)}" ${proj.category === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label" for="pf-status">Status</label>
              <select class="form-select" id="pf-status">
                ${cfg.PROJECT_STATUSES.map((s) => `<option value="${s}" ${proj.status === s ? 'selected' : ''}>${s}</option>`).join('')}
              </select>
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="pf-priority">Priority</label>
              <select class="form-select" id="pf-priority">
                ${cfg.TASK_PRIORITIES.map((p) => `<option value="${p}" ${proj.priority === p ? 'selected' : ''}>${p}</option>`).join('')}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label" for="pf-start">Start Date</label>
              <input class="form-input" id="pf-start" type="date" value="${esc(proj.startDate || '')}" />
            </div>
          </div>
          <div class="form-group" style="margin-bottom:0;">
            <label class="form-label" for="pf-target">Target Completion Date</label>
            <input class="form-input" id="pf-target" type="date" value="${esc(proj.targetDate || '')}" />
          </div>
        </form>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" id="pf-cancel">Cancel</button>
        <button type="submit" form="project-editor-form" class="btn btn-primary">${existing ? 'Save Changes' : 'Create Project'}</button>
      `,
      onMount: (el, close) => {
        el.querySelector('#pf-cancel').addEventListener('click', close);
        el.querySelector('#project-editor-form').addEventListener('submit', async (e) => {
          e.preventDefault();
          const name = PersonalOS.utils.sanitizeText(el.querySelector('#pf-name').value, 200);
          if (!name) return;
          const payload = {
            name,
            description: PersonalOS.utils.sanitizeText(el.querySelector('#pf-desc').value, 2000),
            category: el.querySelector('#pf-category').value,
            status: el.querySelector('#pf-status').value,
            priority: el.querySelector('#pf-priority').value,
            startDate: el.querySelector('#pf-start').value || null,
            targetDate: el.querySelector('#pf-target').value || null
          };
          if (existing) {
            await PersonalOS.core.db.update('Projects', existing.id, payload);
            PersonalOS.components.toast.show('Project updated.', 'success');
          } else {
            const created = await PersonalOS.core.db.create('Projects', payload);
            state.selectedProjectId = created.id;
            PersonalOS.components.toast.show('Project created.', 'success');
          }
          close();
        });
      }
    });
  }

  function openMilestoneModal(projectId) {
    const today = PersonalOS.utils.date.getISODateToday();
    PersonalOS.components.modal.open({
      title: 'Add Project Milestone',
      maxWidth: '460px',
      bodyHtml: `
        <form id="milestone-form">
          <div class="form-group">
            <label class="form-label" for="mf-title">Milestone Title</label>
            <input class="form-input" id="mf-title" type="text" required placeholder="e.g., Finalize Sponsor Pitch Deck" />
          </div>
          <div class="form-group" style="margin-bottom:0;">
            <label class="form-label" for="mf-due">Target Date</label>
            <input class="form-input" id="mf-due" type="date" value="${today}" />
          </div>
        </form>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" id="mf-cancel">Cancel</button>
        <button type="submit" form="milestone-form" class="btn btn-primary">Add Milestone</button>
      `,
      onMount: (el, close) => {
        el.querySelector('#mf-cancel').addEventListener('click', close);
        el.querySelector('#milestone-form').addEventListener('submit', async (e) => {
          e.preventDefault();
          const title = PersonalOS.utils.sanitizeText(el.querySelector('#mf-title').value, 200);
          if (!title) return;
          await PersonalOS.core.db.create('Milestones', {
            projectId,
            title,
            dueDate: el.querySelector('#mf-due').value || null,
            status: 'Pending'
          });
          PersonalOS.components.toast.show('Milestone added.', 'success');
          close();
        });
      }
    });
  }

  async function renderProjectDetail(container, project, tasks, milestones, events, activities) {
    const esc = PersonalOS.utils.escapeHtml;
    const dateUtil = PersonalOS.utils.date;
    const pTasks = tasks.filter((t) => t.projectId === project.id);
    const pMilestones = milestones.filter((m) => m.projectId === project.id);
    const pEvents = events.filter((ev) => ev.projectId === project.id);
    const progress = computeProjectProgress(project, tasks, milestones);

    container.innerHTML = `
      <div class="module-header">
        <div>
          <button type="button" class="btn btn-ghost" id="btn-back-projects" style="margin-bottom:6px; padding-left:0;">
            <i data-lucide="arrow-left"></i><span>All Projects</span>
          </button>
          <h1 class="page-title">${esc(project.name)}</h1>
          <div class="module-meta">
            <span class="badge badge-primary">${esc(project.status)}</span>
            <span class="badge badge-neutral">${esc(project.category)}</span>
            <span class="badge badge-warning">${esc(project.priority)}</span>
            ${project.targetDate ? `<span class="text-xs text-muted">Target: ${esc(dateUtil.formatShortDate(project.targetDate))}</span>` : ''}
          </div>
        </div>
        <div class="hero-actions">
          <button type="button" class="btn btn-primary" id="pd-add-task"><i data-lucide="plus"></i><span>Add Task</span></button>
          <button type="button" class="btn btn-secondary" id="pd-add-milestone"><i data-lucide="flag"></i><span>Add Milestone</span></button>
          <button type="button" class="btn btn-secondary" id="pd-edit-project"><i data-lucide="pencil"></i><span>Edit</span></button>
          <button type="button" class="btn btn-danger" id="pd-del-project"><i data-lucide="trash-2"></i></button>
        </div>
      </div>

      <div class="card" style="margin-bottom: 20px;">
        <div class="card-body">
          <p class="text-secondary" style="margin-bottom: 12px;">${esc(project.description || 'No description added yet.')}</p>
          <div style="display:flex; justify-content:space-between; font-size:12px; margin-bottom:6px;">
            <span class="text-muted">Overall Progress (${pTasks.filter((t) => t.status === 'Completed').length}/${pTasks.length} tasks • ${pMilestones.filter((m) => m.status === 'Completed').length}/${pMilestones.length} milestones)</span>
            <strong>${progress}%</strong>
          </div>
          <div class="progress-track"><div class="progress-fill" style="width:${progress}%"></div></div>
        </div>
      </div>

      <div class="project-detail-grid">
        <div class="card">
          <div class="card-header">
            <h2 class="card-title">Associated Tasks (${pTasks.length})</h2>
          </div>
          ${
            pTasks.length === 0
              ? `<div class="empty-state"><p class="empty-state-desc">No tasks linked to this project yet.</p></div>`
              : `<div class="record-list">
                  ${pTasks
                    .map(
                      (t) => `
                      <div class="record-row">
                        <div class="record-main">
                          <div class="record-title">${esc(t.title)}</div>
                          <div class="record-sub">${esc(t.status)} • ${esc(t.priority)} • Due ${esc(dateUtil.formatShortDate(t.dueDate))}</div>
                        </div>
                        <button type="button" class="btn btn-secondary" data-pd-edit-task="${esc(t.id)}">Edit</button>
                      </div>
                    `
                    )
                    .join('')}
                </div>`
          }
        </div>

        <div style="display:flex; flex-direction:column; gap:20px;">
          <div class="card">
            <div class="card-header">
              <h2 class="card-title">Milestones (${pMilestones.length})</h2>
            </div>
            ${
              pMilestones.length === 0
                ? `<div class="empty-state"><p class="empty-state-desc">Add key milestones to track project delivery stages.</p></div>`
                : `<div class="record-list">
                    ${pMilestones
                      .map(
                        (m) => `
                        <div class="record-row">
                          <div style="display:flex; align-items:center; gap:10px; flex:1; min-width:0;">
                            <input type="checkbox" class="task-checkbox" data-ms-toggle="${esc(m.id)}" ${m.status === 'Completed' ? 'checked' : ''} />
                            <div class="record-main">
                              <div class="record-title" style="${m.status === 'Completed' ? 'text-decoration:line-through;color:var(--text-muted);' : ''}">${esc(m.title)}</div>
                              <div class="record-sub">Target: ${esc(dateUtil.formatShortDate(m.dueDate))}</div>
                            </div>
                          </div>
                          <button type="button" class="btn-icon" data-ms-del="${esc(m.id)}" aria-label="Delete milestone"><i data-lucide="trash-2"></i></button>
                        </div>
                      `
                      )
                      .join('')}
                  </div>`
            }
          </div>

          <div class="card">
            <div class="card-header">
              <h2 class="card-title">Associated Events (${pEvents.length})</h2>
            </div>
            ${
              pEvents.length === 0
                ? `<div class="empty-state"><p class="empty-state-desc">Events linked to this project in Calendar appear here.</p></div>`
                : `<div class="record-list">
                    ${pEvents
                      .map(
                        (ev) => `
                        <div class="record-row">
                          <div class="record-main">
                            <div class="record-title">${esc(ev.title)}</div>
                            <div class="record-sub">${esc(ev.eventType || 'Event')} • ${esc(dateUtil.formatShortDate(ev.startDate))} ${esc(ev.startTime || '')}</div>
                          </div>
                        </div>
                      `
                      )
                      .join('')}
                  </div>`
            }
          </div>
        </div>
      </div>
    `;

    container.querySelector('#btn-back-projects').addEventListener('click', () => {
      state.selectedProjectId = null;
      renderProjects(container);
    });
    container.querySelector('#pd-add-task').addEventListener('click', () => {
      PersonalOS.modules.tasks.openTaskModal(null, project.id);
    });
    container.querySelector('#pd-add-milestone').addEventListener('click', () => openMilestoneModal(project.id));
    container.querySelector('#pd-edit-project').addEventListener('click', () => openProjectModal(project));
    container.querySelector('#pd-del-project').addEventListener('click', () => {
      PersonalOS.components.modal.confirm({
        title: 'Delete Project?',
        message: `Delete "${project.name}"? Associated tasks will remain in Tasks.`,
        confirmLabel: 'Delete Project',
        danger: true,
        onConfirm: async () => {
          await PersonalOS.core.db.softDelete('Projects', project.id);
          state.selectedProjectId = null;
          PersonalOS.components.toast.show('Project deleted.', 'warning');
        }
      });
    });

    container.querySelectorAll('[data-pd-edit-task]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const t = pTasks.find((x) => x.id === btn.dataset.pdEditTask);
        if (t) PersonalOS.modules.tasks.openTaskModal(t);
      });
    });
    container.querySelectorAll('[data-ms-toggle]').forEach((cb) => {
      cb.addEventListener('change', async () => {
        await PersonalOS.core.db.update('Milestones', cb.dataset.msToggle, {
          status: cb.checked ? 'Completed' : 'Pending'
        });
      });
    });
    container.querySelectorAll('[data-ms-del]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        await PersonalOS.core.db.softDelete('Milestones', btn.dataset.msDel);
        PersonalOS.components.toast.show('Milestone removed.', 'warning');
      });
    });

    if (root.lucide) root.lucide.createIcons();
  }

  async function renderProjects(container) {
    const esc = PersonalOS.utils.escapeHtml;
    const cfg = PersonalOS.CONFIG;
    const [projects, tasks, milestones, events, activities] = await Promise.all([
      PersonalOS.core.db.getAll('Projects'),
      PersonalOS.core.db.getAll('Tasks'),
      PersonalOS.core.db.getAll('Milestones'),
      PersonalOS.core.db.getAll('Events'),
      PersonalOS.core.db.getAll('ActivityLogs')
    ]);

    if (state.selectedProjectId) {
      const selected = projects.find((p) => p.id === state.selectedProjectId);
      if (selected) {
        return renderProjectDetail(container, selected, tasks, milestones, events, activities);
      }
      state.selectedProjectId = null;
    }

    const filtered = projects.filter((p) => {
      if (state.statusFilter !== 'All' && p.status !== state.statusFilter) return false;
      if (state.categoryFilter !== 'All' && p.category !== state.categoryFilter) return false;
      return true;
    });

    container.innerHTML = `
      <div class="module-header">
        <div>
          <h1 class="page-title">Project Management</h1>
          <div class="module-meta">
            <span class="badge badge-neutral">${projects.length} projects</span>
            <span class="badge badge-primary">${projects.filter((p) => p.status === 'Active').length} active</span>
            <span class="badge badge-success">${milestones.length} milestones</span>
          </div>
        </div>
        <button type="button" class="btn btn-primary" id="btn-new-project">
          <i data-lucide="plus"></i><span>New Project</span>
        </button>
      </div>

      <div class="filter-toolbar">
        <div class="filter-controls">
          <select class="filter-select" id="pf-filter-status">
            <option value="All">All Statuses</option>
            ${cfg.PROJECT_STATUSES.map((s) => `<option value="${s}" ${state.statusFilter === s ? 'selected' : ''}>${s}</option>`).join('')}
          </select>
          <select class="filter-select" id="pf-filter-category">
            <option value="All">All Categories</option>
            ${cfg.CATEGORIES.map((c) => `<option value="${esc(c)}" ${state.categoryFilter === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}
          </select>
        </div>
      </div>

      ${
        filtered.length === 0
          ? `<div class="card">
               <div class="empty-state">
                 <div class="empty-state-icon"><i data-lucide="folder-kanban"></i></div>
                 <div class="empty-state-title">No projects yet</div>
                 <p class="empty-state-desc">Create projects for university research, PBC flagship events, Project Disha, or IELTS goals.</p>
                 <button type="button" class="btn btn-primary" id="btn-empty-new-proj" style="margin-top:8px;">Create First Project</button>
               </div>
             </div>`
          : `<div class="projects-grid">
              ${filtered
                .map((p) => {
                  const prog = computeProjectProgress(p, tasks, milestones);
                  const taskCount = tasks.filter((t) => t.projectId === p.id).length;
                  const msCount = milestones.filter((m) => m.projectId === p.id).length;
                  return `
                    <div class="project-card">
                      <div class="project-card-top">
                        <div>
                          <div style="font-weight:600; font-size:0.9375rem;">${esc(p.name)}</div>
                          <div class="text-xs text-muted" style="margin-top:2px;">${esc(p.category)}</div>
                        </div>
                        <span class="badge badge-primary">${esc(p.status)}</span>
                      </div>
                      <p class="text-xs text-secondary">${esc(p.description || 'No description')}</p>
                      <div>
                        <div style="display:flex; justify-content:space-between; font-size:11px; margin-bottom:4px;">
                          <span class="text-muted">${taskCount} tasks • ${msCount} milestones</span>
                          <strong>${prog}%</strong>
                        </div>
                        <div class="progress-track"><div class="progress-fill" style="width:${prog}%"></div></div>
                      </div>
                      <div style="display:flex; align-items:center; justify-content:space-between; margin-top:auto;">
                        <span class="text-xs text-muted">${p.targetDate ? `Target: ${esc(PersonalOS.utils.date.formatShortDate(p.targetDate))}` : 'No target date'}</span>
                        <button type="button" class="btn btn-secondary" data-open-project="${esc(p.id)}">Open Project</button>
                      </div>
                    </div>
                  `;
                })
                .join('')}
            </div>`
      }
    `;

    container.querySelector('#btn-new-project').addEventListener('click', () => openProjectModal(null));
    container.querySelector('#btn-empty-new-proj')?.addEventListener('click', () => openProjectModal(null));
    container.querySelector('#pf-filter-status').addEventListener('change', (e) => {
      state.statusFilter = e.target.value;
      renderProjects(container);
    });
    container.querySelector('#pf-filter-category').addEventListener('change', (e) => {
      state.categoryFilter = e.target.value;
      renderProjects(container);
    });
    container.querySelectorAll('[data-open-project]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.selectedProjectId = btn.dataset.openProject;
        renderProjects(container);
      });
    });

    if (root.lucide) root.lucide.createIcons();
  }

  PersonalOS.modules.projects = {
    render: renderProjects,
    openProjectModal,
    computeProjectProgress
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = PersonalOS.modules.projects;
  }
})(typeof window !== 'undefined' ? window : globalThis);
