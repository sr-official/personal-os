/* Personal OS — Goals & Vision Module (Milestone 3) */
(function (root) {
  'use strict';

  const PersonalOS = (root.PersonalOS = root.PersonalOS || {});
  PersonalOS.modules = PersonalOS.modules || {};

  const state = {
    search: '',
    horizon: 'All',
    domain: 'All',
    status: 'All'
  };

  function computeGoalProgress(goal) {
    const ms = goal.milestones || [];
    if (ms.length > 0) {
      const done = ms.filter((m) => m.done).length;
      return Math.round((done / ms.length) * 100);
    }
    const manual = Number(goal.progress || 0);
    return Math.max(0, Math.min(100, Number.isFinite(manual) ? manual : 0));
  }

  function priorityBadge(priority) {
    if (priority === 'Critical') return 'badge-danger';
    if (priority === 'High') return 'badge-warning';
    if (priority === 'Medium') return 'badge-primary';
    return 'badge-neutral';
  }

  function statusBadge(status) {
    if (status === 'Achieved') return 'badge-success';
    if (status === 'In Progress') return 'badge-primary';
    if (status === 'Paused') return 'badge-warning';
    return 'badge-neutral';
  }

  async function openGoalModal(existing = null) {
    const esc = PersonalOS.utils.escapeHtml;
    const cfg = PersonalOS.CONFIG;
    const [projects, tasks] = await Promise.all([
      PersonalOS.core.db.getAll('Projects'),
      PersonalOS.core.db.getAll('Tasks')
    ]);

    const goal = existing || {
      title: '',
      description: '',
      horizon: 'Monthly',
      category: 'Academic',
      status: 'In Progress',
      priority: 'High',
      targetDate: '',
      reviewSchedule: 'Weekly',
      projectId: '',
      linkedTaskId: '',
      progress: 0,
      milestones: []
    };

    let workingMilestones = (goal.milestones || []).map((m) => Object.assign({}, m));

    PersonalOS.components.modal.open({
      title: existing ? 'Edit Goal' : 'Create Goal',
      maxWidth: '600px',
      bodyHtml: `
        <form id="goal-editor-form">
          <div class="form-group">
            <label class="form-label" for="gf-title">Goal Title</label>
            <input class="form-input" id="gf-title" type="text" required value="${esc(goal.title)}" placeholder="e.g., Achieve IELTS Overall Band 7.5" />
          </div>
          <div class="form-group">
            <label class="form-label" for="gf-desc">Description &amp; Why It Matters</label>
            <textarea class="form-textarea" id="gf-desc" placeholder="Measurable outcome, motivation, and success criteria...">${esc(goal.description || '')}</textarea>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="gf-horizon">Time Horizon</label>
              <select class="form-select" id="gf-horizon">
                ${cfg.GOAL_HORIZONS.map((h) => `<option value="${h}" ${goal.horizon === h ? 'selected' : ''}>${h}</option>`).join('')}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label" for="gf-domain">Domain</label>
              <select class="form-select" id="gf-domain">
                ${cfg.GOAL_DOMAINS.map((d) => `<option value="${esc(d)}" ${goal.category === d ? 'selected' : ''}>${esc(d)}</option>`).join('')}
              </select>
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="gf-status">Status</label>
              <select class="form-select" id="gf-status">
                ${cfg.GOAL_STATUSES.map((s) => `<option value="${s}" ${goal.status === s ? 'selected' : ''}>${s}</option>`).join('')}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label" for="gf-priority">Priority</label>
              <select class="form-select" id="gf-priority">
                ${cfg.TASK_PRIORITIES.map((p) => `<option value="${p}" ${goal.priority === p ? 'selected' : ''}>${p}</option>`).join('')}
              </select>
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="gf-target">Target Date</label>
              <input class="form-input" id="gf-target" type="date" value="${esc(goal.targetDate || '')}" />
            </div>
            <div class="form-group">
              <label class="form-label" for="gf-review">Review Schedule</label>
              <select class="form-select" id="gf-review">
                ${cfg.GOAL_REVIEW_SCHEDULES.map((r) => `<option value="${r}" ${goal.reviewSchedule === r ? 'selected' : ''}>${r}</option>`).join('')}
              </select>
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="gf-project">Linked Project</label>
              <select class="form-select" id="gf-project">
                <option value="">— None —</option>
                ${projects.map((p) => `<option value="${esc(p.id)}" ${goal.projectId === p.id ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label" for="gf-task">Key Linked Task</label>
              <select class="form-select" id="gf-task">
                <option value="">— None —</option>
                ${tasks.slice(0, 50).map((t) => `<option value="${esc(t.id)}" ${goal.linkedTaskId === t.id ? 'selected' : ''}>${esc(t.title)}</option>`).join('')}
              </select>
            </div>
          </div>
          <div class="form-group">
            <label class="form-label">Measurable Milestones (Auto-calculates Progress)</label>
            <div class="subtask-list" id="gf-ms-list"></div>
            <div style="display:flex; gap:8px;">
              <input class="form-input" id="gf-new-ms" type="text" placeholder="Add measurable milestone..." />
              <button type="button" class="btn btn-secondary" id="gf-add-ms">Add</button>
            </div>
          </div>
          <div class="form-group" style="margin-bottom:0;" id="gf-manual-progress-wrap">
            <label class="form-label" for="gf-progress">Manual Progress (<span id="gf-progress-val">${Number(goal.progress || 0)}</span>% — used when no milestones)</label>
            <input id="gf-progress" type="range" min="0" max="100" step="5" value="${Number(goal.progress || 0)}" style="width:100%;" />
          </div>
        </form>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" id="gf-cancel">Cancel</button>
        <button type="submit" form="goal-editor-form" class="btn btn-primary">${existing ? 'Update Goal' : 'Create Goal'}</button>
      `,
      onMount: (el, close) => {
        const msListEl = el.querySelector('#gf-ms-list');
        const newMsInput = el.querySelector('#gf-new-ms');
        const rangeInput = el.querySelector('#gf-progress');
        const rangeVal = el.querySelector('#gf-progress-val');

        rangeInput.addEventListener('input', () => {
          rangeVal.textContent = rangeInput.value;
        });

        const renderMs = () => {
          if (workingMilestones.length === 0) {
            msListEl.innerHTML = `<div class="text-xs text-muted">No milestones yet. Add milestones or use the progress slider below.</div>`;
            return;
          }
          msListEl.innerHTML = workingMilestones
            .map(
              (m, idx) => `
              <div class="subtask-item ${m.done ? 'done' : ''}">
                <input type="checkbox" data-gms-toggle="${idx}" ${m.done ? 'checked' : ''} />
                <span style="flex:1;">${esc(m.title)}</span>
                <button type="button" class="btn-ghost text-xs" data-gms-del="${idx}" aria-label="Remove milestone">&times;</button>
              </div>
            `
            )
            .join('');

          msListEl.querySelectorAll('[data-gms-toggle]').forEach((cb) => {
            cb.addEventListener('change', () => {
              workingMilestones[Number(cb.dataset.gmsToggle)].done = cb.checked;
              renderMs();
            });
          });
          msListEl.querySelectorAll('[data-gms-del]').forEach((btn) => {
            btn.addEventListener('click', () => {
              workingMilestones.splice(Number(btn.dataset.gmsDel), 1);
              renderMs();
            });
          });
        };

        const addMs = () => {
          const text = PersonalOS.utils.sanitizeText(newMsInput.value, 200);
          if (!text) return;
          workingMilestones.push({ id: PersonalOS.utils.uuid(), title: text, done: false });
          newMsInput.value = '';
          renderMs();
        };

        el.querySelector('#gf-add-ms').addEventListener('click', addMs);
        newMsInput.addEventListener('keydown', (e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            addMs();
          }
        });
        renderMs();

        el.querySelector('#gf-cancel').addEventListener('click', close);
        el.querySelector('#goal-editor-form').addEventListener('submit', async (e) => {
          e.preventDefault();
          const title = PersonalOS.utils.sanitizeText(el.querySelector('#gf-title').value, 200);
          if (!title) return;
          const payload = {
            title,
            description: PersonalOS.utils.sanitizeText(el.querySelector('#gf-desc').value, 2000),
            horizon: el.querySelector('#gf-horizon').value,
            category: el.querySelector('#gf-domain').value,
            status: el.querySelector('#gf-status').value,
            priority: el.querySelector('#gf-priority').value,
            targetDate: el.querySelector('#gf-target').value || null,
            reviewSchedule: el.querySelector('#gf-review').value,
            projectId: el.querySelector('#gf-project').value,
            linkedTaskId: el.querySelector('#gf-task').value,
            milestones: workingMilestones,
            progress: workingMilestones.length > 0
              ? Math.round((workingMilestones.filter((m) => m.done).length / workingMilestones.length) * 100)
              : Number(rangeInput.value)
          };
          if (payload.progress === 100 && payload.status === 'In Progress') {
            payload.status = 'Achieved';
          }
          if (existing) {
            await PersonalOS.core.db.update('Goals', existing.id, payload);
            PersonalOS.components.toast.show('Goal updated.', 'success');
          } else {
            await PersonalOS.core.db.create('Goals', payload);
            PersonalOS.components.toast.show('Goal created.', 'success');
          }
          close();
        });
      }
    });
  }

  async function renderGoals(container) {
    const esc = PersonalOS.utils.escapeHtml;
    const cfg = PersonalOS.CONFIG;
    const [goals, projects] = await Promise.all([
      PersonalOS.core.db.getAll('Goals'),
      PersonalOS.core.db.getAll('Projects')
    ]);

    const projectMap = new Map(projects.map((p) => [p.id, p]));
    const q = state.search.trim().toLowerCase();
    const filtered = goals.filter((g) => {
      if (state.horizon !== 'All' && g.horizon !== state.horizon) return false;
      if (state.domain !== 'All' && g.category !== state.domain) return false;
      if (state.status !== 'All' && g.status !== state.status) return false;
      if (q && !`${g.title} ${g.description || ''} ${g.category || ''}`.toLowerCase().includes(q)) return false;
      return true;
    });

    const achievedCount = goals.filter((g) => g.status === 'Achieved').length;

    container.innerHTML = `
      <div class="module-header">
        <div>
          <h1 class="page-title">Goals &amp; Vision</h1>
          <div class="module-meta">
            <span class="badge badge-neutral">${goals.length} total goals</span>
            <span class="badge badge-primary">${goals.filter((g) => g.status === 'In Progress').length} in progress</span>
            <span class="badge badge-success">${achievedCount} achieved</span>
          </div>
        </div>
        <button type="button" class="btn btn-primary" id="btn-new-goal">
          <i data-lucide="plus"></i><span>New Goal</span>
        </button>
      </div>

      <div class="filter-toolbar">
        <div class="filter-controls">
          <input class="filter-input" id="gf-search" type="text" placeholder="Search goals..." value="${esc(state.search)}" />
          <select class="filter-select" id="gf-filter-horizon">
            <option value="All">All Horizons</option>
            ${cfg.GOAL_HORIZONS.map((h) => `<option value="${h}" ${state.horizon === h ? 'selected' : ''}>${h}</option>`).join('')}
          </select>
          <select class="filter-select" id="gf-filter-domain">
            <option value="All">All Domains</option>
            ${cfg.GOAL_DOMAINS.map((d) => `<option value="${esc(d)}" ${state.domain === d ? 'selected' : ''}>${esc(d)}</option>`).join('')}
          </select>
          <select class="filter-select" id="gf-filter-status">
            <option value="All">All Statuses</option>
            ${cfg.GOAL_STATUSES.map((s) => `<option value="${s}" ${state.status === s ? 'selected' : ''}>${s}</option>`).join('')}
          </select>
        </div>
      </div>

      ${
        filtered.length === 0
          ? `<div class="card">
               <div class="empty-state">
                 <div class="empty-state-icon"><i data-lucide="target"></i></div>
                 <div class="empty-state-title">No goals recorded yet</div>
                 <p class="empty-state-desc">Define Daily, Weekly, Monthly, Annual, or Long-Term goals for HRM academics, IELTS, career, and leadership.</p>
                 <button type="button" class="btn btn-primary" id="btn-empty-goal" style="margin-top:8px;">Create First Goal</button>
               </div>
             </div>`
          : `<div class="projects-grid">
              ${filtered
                .map((g) => {
                  const pct = computeGoalProgress(g);
                  const ms = g.milestones || [];
                  const msDone = ms.filter((m) => m.done).length;
                  const proj = g.projectId ? projectMap.get(g.projectId) : null;
                  return `
                    <div class="project-card">
                      <div class="project-card-top">
                        <div>
                          <div style="font-weight:600; font-size:0.9375rem;">${esc(g.title)}</div>
                          <div class="module-meta" style="margin-top:4px;">
                            <span class="badge badge-neutral">${esc(g.horizon)}</span>
                            <span class="badge badge-english">${esc(g.category)}</span>
                            <span class="badge ${priorityBadge(g.priority)}">${esc(g.priority)}</span>
                          </div>
                        </div>
                        <span class="badge ${statusBadge(g.status)}">${esc(g.status)}</span>
                      </div>
                      <p class="text-xs text-secondary">${esc(g.description || 'No description added.')}</p>
                      ${
                        ms.length > 0
                          ? `<div style="display:flex; flex-direction:column; gap:4px;">
                              ${ms
                                .slice(0, 4)
                                .map(
                                  (m, idx) => `
                                  <label class="subtask-item ${m.done ? 'done' : ''}" style="cursor:pointer;">
                                    <input type="checkbox" data-goal-ms="${esc(g.id)}" data-ms-idx="${idx}" ${m.done ? 'checked' : ''} />
                                    <span style="flex:1;">${esc(m.title)}</span>
                                  </label>
                                `
                                )
                                .join('')}
                            </div>`
                          : ''
                      }
                      <div>
                        <div style="display:flex; justify-content:space-between; font-size:11px; margin-bottom:4px;">
                          <span class="text-muted">${ms.length > 0 ? `${msDone}/${ms.length} milestones` : 'Progress'} • Review: ${esc(g.reviewSchedule || 'Weekly')}</span>
                          <strong>${pct}%</strong>
                        </div>
                        <div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>
                      </div>
                      <div style="display:flex; align-items:center; justify-content:space-between; margin-top:auto; gap:8px;">
                        <span class="text-xs text-muted">${proj ? `Project: ${esc(proj.name)}` : g.targetDate ? `Target: ${esc(PersonalOS.utils.date.formatShortDate(g.targetDate))}` : 'No target date'}</span>
                        <div style="display:flex; gap:4px;">
                          <button type="button" class="btn-icon" data-goal-edit="${esc(g.id)}" title="Edit Goal"><i data-lucide="pencil"></i></button>
                          <button type="button" class="btn-icon" data-goal-del="${esc(g.id)}" title="Delete Goal"><i data-lucide="trash-2"></i></button>
                        </div>
                      </div>
                    </div>
                  `;
                })
                .join('')}
            </div>`
      }
    `;

    container.querySelector('#btn-new-goal').addEventListener('click', () => openGoalModal(null));
    container.querySelector('#btn-empty-goal')?.addEventListener('click', () => openGoalModal(null));

    container.querySelector('#gf-search').addEventListener('input', (e) => {
      state.search = e.target.value;
      renderGoals(container);
      const el = container.querySelector('#gf-search');
      if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); }
    });
    container.querySelector('#gf-filter-horizon').addEventListener('change', (e) => {
      state.horizon = e.target.value;
      renderGoals(container);
    });
    container.querySelector('#gf-filter-domain').addEventListener('change', (e) => {
      state.domain = e.target.value;
      renderGoals(container);
    });
    container.querySelector('#gf-filter-status').addEventListener('change', (e) => {
      state.status = e.target.value;
      renderGoals(container);
    });

    container.querySelectorAll('[data-goal-ms]').forEach((cb) => {
      cb.addEventListener('change', async () => {
        const g = goals.find((x) => x.id === cb.dataset.goalMs);
        if (!g) return;
        const idx = Number(cb.dataset.msIdx);
        const nextMs = (g.milestones || []).map((m, i) => (i === idx ? Object.assign({}, m, { done: cb.checked }) : m));
        const pct = Math.round((nextMs.filter((m) => m.done).length / nextMs.length) * 100);
        await PersonalOS.core.db.update('Goals', g.id, {
          milestones: nextMs,
          progress: pct,
          status: pct === 100 ? 'Achieved' : g.status === 'Achieved' ? 'In Progress' : g.status
        });
      });
    });

    container.querySelectorAll('[data-goal-edit]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const g = goals.find((x) => x.id === btn.dataset.goalEdit);
        if (g) openGoalModal(g);
      });
    });

    container.querySelectorAll('[data-goal-del]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const g = goals.find((x) => x.id === btn.dataset.goalDel);
        if (!g) return;
        PersonalOS.components.modal.confirm({
          title: 'Delete Goal?',
          message: `Delete "${g.title}"?`,
          confirmLabel: 'Delete',
          danger: true,
          onConfirm: async () => {
            await PersonalOS.core.db.softDelete('Goals', g.id);
            PersonalOS.components.toast.show('Goal deleted.', 'warning');
          }
        });
      });
    });

    if (root.lucide) root.lucide.createIcons();
  }

  PersonalOS.modules.goals = {
    render: renderGoals,
    openGoalModal,
    computeGoalProgress
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = PersonalOS.modules.goals;
  }
})(typeof window !== 'undefined' ? window : globalThis);
