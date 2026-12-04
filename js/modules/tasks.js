/* Personal OS — Universal Task Management Module (Milestone 2) */
(function (root) {
  'use strict';

  const PersonalOS = (root.PersonalOS = root.PersonalOS || {});
  PersonalOS.modules = PersonalOS.modules || {};

  const state = {
    view: 'list', // 'list' | 'kanban' | 'calendar'
    search: '',
    status: 'All',
    priority: 'All',
    category: 'All',
    projectId: 'All',
    selectedIds: new Set(),
    calYear: new Date().getFullYear(),
    calMonth: new Date().getMonth()
  };

  function priorityBadge(priority) {
    if (priority === 'Critical') return 'badge-danger';
    if (priority === 'High') return 'badge-warning';
    if (priority === 'Medium') return 'badge-primary';
    return 'badge-neutral';
  }

  function statusBadge(status) {
    if (status === 'Completed') return 'badge-success';
    if (status === 'In Progress') return 'badge-primary';
    if (status === 'On Hold') return 'badge-warning';
    if (status === 'Cancelled') return 'badge-danger';
    return 'badge-neutral';
  }

  function computeNextRecurringDate(dueDateStr, recurrence) {
    const base = dueDateStr ? new Date(dueDateStr + 'T00:00:00') : new Date();
    if (Number.isNaN(base.getTime())) return PersonalOS.utils.date.getISODateToday();
    if (recurrence === 'Daily') base.setDate(base.getDate() + 1);
    else if (recurrence === 'Weekly') base.setDate(base.getDate() + 7);
    else if (recurrence === 'Monthly') base.setMonth(base.getMonth() + 1);
    const y = base.getFullYear();
    const m = String(base.getMonth() + 1).padStart(2, '0');
    const d = String(base.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  async function handleStatusTransition(task, newStatus) {
    await PersonalOS.core.db.update('Tasks', task.id, { status: newStatus });

    // Spawn next recurring instance when completing a recurring task
    if (
      newStatus === 'Completed' &&
      task.status !== 'Completed' &&
      task.recurrence &&
      task.recurrence !== 'None'
    ) {
      const nextDue = computeNextRecurringDate(task.dueDate, task.recurrence);
      const resetSubtasks = (task.subtasks || []).map((st) => ({
        id: PersonalOS.utils.uuid(),
        title: st.title,
        done: false
      }));
      await PersonalOS.core.db.create('Tasks', {
        title: task.title,
        category: task.category,
        priority: task.priority,
        status: 'Not Started',
        startDate: PersonalOS.utils.date.getISODateToday(),
        dueDate: nextDue,
        recurrence: task.recurrence,
        projectId: task.projectId || '',
        dependencyId: '',
        tags: task.tags || [],
        subtasks: resetSubtasks,
        notes: task.notes || ''
      });
      PersonalOS.components.toast.show(`Next recurring task scheduled for ${nextDue}.`, 'info');
    }
  }

  async function openTaskModal(existingTask = null, defaultProjectId = '') {
    const esc = PersonalOS.utils.escapeHtml;
    const cfg = PersonalOS.CONFIG;
    const [projects, allTasks] = await Promise.all([
      PersonalOS.core.db.getAll('Projects'),
      PersonalOS.core.db.getAll('Tasks')
    ]);

    const task = existingTask || {
      title: '',
      category: cfg.CATEGORIES[0],
      priority: 'Medium',
      status: 'Not Started',
      startDate: PersonalOS.utils.date.getISODateToday(),
      dueDate: PersonalOS.utils.date.getISODateToday(),
      recurrence: 'None',
      projectId: defaultProjectId || '',
      dependencyId: '',
      tags: [],
      subtasks: [],
      notes: ''
    };

    let workingSubtasks = (task.subtasks || []).map((s) => Object.assign({}, s));
    const depCandidates = allTasks.filter((t) => !existingTask || t.id !== existingTask.id);

    const bodyHtml = `
      <form id="task-editor-form">
        <div class="form-group">
          <label class="form-label" for="tf-title">Task Title</label>
          <input class="form-input" id="tf-title" type="text" required value="${esc(task.title)}" placeholder="e.g., Draft PBC Event Proposal" />
        </div>

        <div class="form-row">
          <div class="form-group">
            <label class="form-label" for="tf-status">Status</label>
            <select class="form-select" id="tf-status">
              ${cfg.TASK_STATUSES.map((s) => `<option value="${s}" ${task.status === s ? 'selected' : ''}>${s}</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label" for="tf-priority">Priority</label>
            <select class="form-select" id="tf-priority">
              ${cfg.TASK_PRIORITIES.map((p) => `<option value="${p}" ${task.priority === p ? 'selected' : ''}>${p}</option>`).join('')}
            </select>
          </div>
        </div>

        <div class="form-row">
          <div class="form-group">
            <label class="form-label" for="tf-category">Category</label>
            <select class="form-select" id="tf-category">
              ${cfg.CATEGORIES.map((c) => `<option value="${esc(c)}" ${task.category === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label" for="tf-project">Associated Project</label>
            <select class="form-select" id="tf-project">
              <option value="">— No Project —</option>
              ${projects.map((p) => `<option value="${esc(p.id)}" ${task.projectId === p.id ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}
            </select>
          </div>
        </div>

        <div class="form-row">
          <div class="form-group">
            <label class="form-label" for="tf-start">Start Date</label>
            <input class="form-input" id="tf-start" type="date" value="${esc(task.startDate || '')}" />
          </div>
          <div class="form-group">
            <label class="form-label" for="tf-due">Due Date</label>
            <input class="form-input" id="tf-due" type="date" value="${esc(task.dueDate || '')}" />
          </div>
        </div>

        <div class="form-row">
          <div class="form-group">
            <label class="form-label" for="tf-recurrence">Recurrence</label>
            <select class="form-select" id="tf-recurrence">
              ${cfg.RECURRENCE_OPTIONS.map((r) => `<option value="${r}" ${(task.recurrence || 'None') === r ? 'selected' : ''}>${r}</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label" for="tf-dependency">Depends On Task</label>
            <select class="form-select" id="tf-dependency">
              <option value="">— None —</option>
              ${depCandidates.map((d) => `<option value="${esc(d.id)}" ${task.dependencyId === d.id ? 'selected' : ''}>${esc(d.title)}</option>`).join('')}
            </select>
          </div>
        </div>

        <div class="form-group">
          <label class="form-label" for="tf-tags">Tags (comma-separated)</label>
          <input class="form-input" id="tf-tags" type="text" value="${esc((task.tags || []).join(', '))}" placeholder="e.g., hrm, urgent, pbc" />
        </div>

        <div class="form-group">
          <label class="form-label">Subtasks &amp; Checklist</label>
          <div class="subtask-list" id="tf-subtask-list"></div>
          <div style="display:flex; gap:8px;">
            <input class="form-input" id="tf-new-subtask" type="text" placeholder="Add a subtask or checklist item..." />
            <button type="button" class="btn btn-secondary" id="tf-add-subtask-btn">Add</button>
          </div>
        </div>

        <div class="form-group" style="margin-bottom:0;">
          <label class="form-label" for="tf-notes">Notes</label>
          <textarea class="form-textarea" id="tf-notes" placeholder="Context, links, or deliverable notes...">${esc(task.notes || '')}</textarea>
        </div>
      </form>
    `;

    const footerHtml = `
      <button type="button" class="btn btn-secondary" id="tf-cancel">Cancel</button>
      <button type="submit" form="task-editor-form" class="btn btn-primary">${existingTask ? 'Update Task' : 'Create Task'}</button>
    `;

    PersonalOS.components.modal.open({
      title: existingTask ? 'Edit Task' : 'Create New Task',
      maxWidth: '600px',
      bodyHtml,
      footerHtml,
      onMount: (el, close) => {
        const listEl = el.querySelector('#tf-subtask-list');
        const newSubInput = el.querySelector('#tf-new-subtask');

        const renderSubtasks = () => {
          if (workingSubtasks.length === 0) {
            listEl.innerHTML = `<div class="text-xs text-muted">No subtasks added yet.</div>`;
            return;
          }
          listEl.innerHTML = workingSubtasks
            .map(
              (st, idx) => `
              <div class="subtask-item ${st.done ? 'done' : ''}">
                <input type="checkbox" data-st-toggle="${idx}" ${st.done ? 'checked' : ''} />
                <span style="flex:1;">${esc(st.title)}</span>
                <button type="button" class="btn-ghost text-xs" data-st-del="${idx}" aria-label="Remove subtask">&times;</button>
              </div>
            `
            )
            .join('');

          listEl.querySelectorAll('[data-st-toggle]').forEach((cb) => {
            cb.addEventListener('change', () => {
              workingSubtasks[Number(cb.dataset.stToggle)].done = cb.checked;
              renderSubtasks();
            });
          });
          listEl.querySelectorAll('[data-st-del]').forEach((btn) => {
            btn.addEventListener('click', () => {
              workingSubtasks.splice(Number(btn.dataset.stDel), 1);
              renderSubtasks();
            });
          });
        };

        const addSubtask = () => {
          const val = PersonalOS.utils.sanitizeText(newSubInput.value, 200);
          if (!val) return;
          workingSubtasks.push({ id: PersonalOS.utils.uuid(), title: val, done: false });
          newSubInput.value = '';
          renderSubtasks();
        };

        el.querySelector('#tf-add-subtask-btn').addEventListener('click', addSubtask);
        newSubInput.addEventListener('keydown', (e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            addSubtask();
          }
        });

        renderSubtasks();
        el.querySelector('#tf-cancel').addEventListener('click', close);

        el.querySelector('#task-editor-form').addEventListener('submit', async (e) => {
          e.preventDefault();
          const title = PersonalOS.utils.sanitizeText(el.querySelector('#tf-title').value, 240);
          if (!title) return;

          const tags = el
            .querySelector('#tf-tags')
            .value.split(',')
            .map((t) => PersonalOS.utils.sanitizeText(t, 40))
            .filter(Boolean);

          const payload = {
            title,
            status: el.querySelector('#tf-status').value,
            priority: el.querySelector('#tf-priority').value,
            category: el.querySelector('#tf-category').value,
            projectId: el.querySelector('#tf-project').value,
            startDate: el.querySelector('#tf-start').value || null,
            dueDate: el.querySelector('#tf-due').value || null,
            recurrence: el.querySelector('#tf-recurrence').value,
            dependencyId: el.querySelector('#tf-dependency').value,
            tags,
            subtasks: workingSubtasks,
            notes: PersonalOS.utils.sanitizeText(el.querySelector('#tf-notes').value, 2000)
          };

          if (existingTask) {
            const prevStatus = existingTask.status;
            await PersonalOS.core.db.update('Tasks', existingTask.id, payload);
            if (payload.status === 'Completed' && prevStatus !== 'Completed' && payload.recurrence !== 'None') {
              await handleStatusTransition(Object.assign({}, existingTask, payload, { status: prevStatus }), 'Completed');
            }
            PersonalOS.components.toast.show('Task updated.', 'success');
          } else {
            await PersonalOS.core.db.create('Tasks', payload);
            PersonalOS.components.toast.show('Task created.', 'success');
          }
          close();
        });
      }
    });
  }

  function filterTasks(tasks) {
    const q = state.search.trim().toLowerCase();
    return tasks.filter((t) => {
      if (state.status !== 'All' && t.status !== state.status) return false;
      if (state.priority !== 'All' && t.priority !== state.priority) return false;
      if (state.category !== 'All' && t.category !== state.category) return false;
      if (state.projectId !== 'All' && (t.projectId || '') !== state.projectId) return false;
      if (q) {
        const hay = `${t.title} ${t.notes || ''} ${(t.tags || []).join(' ')} ${t.category || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }

  function renderListView(tasks, projectMap, taskMap) {
    const esc = PersonalOS.utils.escapeHtml;
    const dateUtil = PersonalOS.utils.date;

    if (tasks.length === 0) {
      return `
        <div class="card">
          <div class="empty-state">
            <div class="empty-state-icon"><i data-lucide="check-square"></i></div>
            <div class="empty-state-title">No matching tasks</div>
            <p class="empty-state-desc">Create a task or adjust your active filters to see your workload.</p>
          </div>
        </div>
      `;
    }

    return `
      <div class="card">
        ${tasks
          .map((t) => {
            const subs = t.subtasks || [];
            const doneSubs = subs.filter((s) => s.done).length;
            const dep = t.dependencyId ? taskMap.get(t.dependencyId) : null;
            const depBlocked = dep && dep.status !== 'Completed';
            const proj = t.projectId ? projectMap.get(t.projectId) : null;
            const overdue = t.status !== 'Completed' && t.status !== 'Cancelled' && dateUtil.isOverdue(t.dueDate);
            const checked = state.selectedIds.has(t.id);

            return `
              <div class="task-row ${t.status === 'Completed' ? 'completed' : ''}">
                <input type="checkbox" class="task-checkbox" data-select-task="${esc(t.id)}" ${checked ? 'checked' : ''} aria-label="Select task" />
                <div class="task-row-main">
                  <div class="task-row-title">${esc(t.title)}</div>
                  <div class="task-row-meta">
                    <span class="badge ${priorityBadge(t.priority)}">${esc(t.priority)}</span>
                    <span class="badge ${statusBadge(t.status)}">${esc(t.status)}</span>
                    ${t.category ? `<span class="badge badge-neutral">${esc(t.category)}</span>` : ''}
                    ${proj ? `<span class="badge badge-primary">${esc(proj.name)}</span>` : ''}
                    ${t.dueDate ? `<span class="${overdue ? 'badge badge-danger' : ''}">Due ${esc(dateUtil.formatShortDate(t.dueDate))}</span>` : ''}
                    ${t.recurrence && t.recurrence !== 'None' ? `<span class="badge badge-neutral">${esc(t.recurrence)}</span>` : ''}
                    ${subs.length > 0 ? `<span class="badge badge-neutral">${doneSubs}/${subs.length} subtasks</span>` : ''}
                    ${depBlocked ? `<span class="badge badge-warning">Blocked by: ${esc(dep.title)}</span>` : ''}
                  </div>
                </div>
                <div class="task-row-actions">
                  ${
                    t.status !== 'Completed'
                      ? `<button type="button" class="btn btn-secondary" data-task-done="${esc(t.id)}" title="Mark Completed"><i data-lucide="check"></i></button>`
                      : `<button type="button" class="btn btn-ghost" data-task-reopen="${esc(t.id)}" title="Reopen"><i data-lucide="rotate-ccw"></i></button>`
                  }
                  <button type="button" class="btn-icon" data-task-edit="${esc(t.id)}" title="Edit Task" aria-label="Edit Task"><i data-lucide="pencil"></i></button>
                  <button type="button" class="btn-icon" data-task-del="${esc(t.id)}" title="Delete Task" aria-label="Delete Task"><i data-lucide="trash-2"></i></button>
                </div>
              </div>
            `;
          })
          .join('')}
      </div>
    `;
  }

  function renderKanbanView(tasks, projectMap) {
    const esc = PersonalOS.utils.escapeHtml;
    const statuses = PersonalOS.CONFIG.TASK_STATUSES;

    return `
      <div class="kanban-board">
        ${statuses
          .map((st) => {
            const colTasks = tasks.filter((t) => t.status === st);
            return `
              <div class="kanban-column">
                <div class="kanban-col-header">
                  <span>${esc(st)}</span>
                  <span class="badge badge-neutral">${colTasks.length}</span>
                </div>
                <div class="kanban-col-body">
                  ${
                    colTasks.length === 0
                      ? `<div class="text-xs text-muted" style="padding:8px; text-align:center;">Empty</div>`
                      : colTasks
                          .map((t) => {
                            const proj = t.projectId ? projectMap.get(t.projectId) : null;
                            return `
                              <div class="kanban-card">
                                <div class="kanban-card-title">${esc(t.title)}</div>
                                <div style="display:flex; gap:4px; flex-wrap:wrap;">
                                  <span class="badge ${priorityBadge(t.priority)}">${esc(t.priority)}</span>
                                  ${proj ? `<span class="badge badge-primary">${esc(proj.name)}</span>` : ''}
                                </div>
                                <div class="text-xs text-muted">${t.dueDate ? `Due ${esc(PersonalOS.utils.date.formatShortDate(t.dueDate))}` : 'No due date'}</div>
                                <div style="display:flex; align-items:center; justify-content:space-between; gap:6px; margin-top:2px;">
                                  <select class="filter-select" style="height:26px; font-size:11px; flex:1;" data-kanban-move="${esc(t.id)}" aria-label="Move status">
                                    ${statuses.map((opt) => `<option value="${opt}" ${opt === t.status ? 'selected' : ''}>${opt}</option>`).join('')}
                                  </select>
                                  <button type="button" class="btn-icon" style="width:26px;height:26px;" data-task-edit="${esc(t.id)}" aria-label="Edit Task"><i data-lucide="pencil"></i></button>
                                </div>
                              </div>
                            `;
                          })
                          .join('')
                  }
                </div>
              </div>
            `;
          })
          .join('')}
      </div>
    `;
  }

  function renderTaskCalendarView(tasks) {
    const esc = PersonalOS.utils.escapeHtml;
    const year = state.calYear;
    const month = state.calMonth;
    const firstDay = new Date(year, month, 1);
    const startDow = firstDay.getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const todayIso = PersonalOS.utils.date.getISODateToday();
    const monthName = new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' }).format(firstDay);

    const cells = [];
    for (let i = 0; i < startDow; i++) {
      cells.push(`<div class="cal-cell outside"></div>`);
    }
    for (let day = 1; day <= daysInMonth; day++) {
      const iso = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      const dayTasks = tasks.filter((t) => t.dueDate === iso);
      cells.push(`
        <div class="cal-cell ${iso === todayIso ? 'today' : ''}">
          <span class="cal-day-num">${day}</span>
          ${dayTasks
            .slice(0, 3)
            .map((t) => `<div class="cal-pill type-task" data-task-edit="${esc(t.id)}" title="${esc(t.title)}">${esc(t.title)}</div>`)
            .join('')}
          ${dayTasks.length > 3 ? `<div class="text-xs text-muted">+${dayTasks.length - 3} more</div>` : ''}
        </div>
      `);
    }

    return `
      <div class="cal-toolbar">
        <div style="display:flex; align-items:center; gap:8px;">
          <button type="button" class="btn btn-secondary" id="tcal-prev">&larr;</button>
          <strong style="min-width:150px; text-align:center;">${esc(monthName)}</strong>
          <button type="button" class="btn btn-secondary" id="tcal-next">&rarr;</button>
        </div>
        <span class="text-xs text-muted">Click any task pill to edit</span>
      </div>
      <div class="cal-month-grid">
        ${['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => `<div class="cal-dow">${d}</div>`).join('')}
        ${cells.join('')}
      </div>
    `;
  }

  async function renderTasks(container) {
    const esc = PersonalOS.utils.escapeHtml;
    const cfg = PersonalOS.CONFIG;
    const [allTasks, projects] = await Promise.all([
      PersonalOS.core.db.getAll('Tasks'),
      PersonalOS.core.db.getAll('Projects')
    ]);

    const projectMap = new Map(projects.map((p) => [p.id, p]));
    const taskMap = new Map(allTasks.map((t) => [t.id, t]));
    const filtered = filterTasks(allTasks);

    // Prune stale selected IDs
    for (const id of Array.from(state.selectedIds)) {
      if (!taskMap.has(id)) state.selectedIds.delete(id);
    }

    const bulkBarHtml =
      state.selectedIds.size > 0
        ? `
        <div class="bulk-bar">
          <strong class="text-xs">${state.selectedIds.size} task(s) selected</strong>
          <div style="display:flex; gap:8px; flex-wrap:wrap;">
            <button type="button" class="btn btn-primary" id="bulk-complete-btn">Mark Completed</button>
            <button type="button" class="btn btn-secondary" id="bulk-inprogress-btn">Set In Progress</button>
            <button type="button" class="btn btn-danger" id="bulk-delete-btn">Delete Selected</button>
            <button type="button" class="btn btn-ghost" id="bulk-clear-btn">Clear</button>
          </div>
        </div>
      `
        : '';

    let viewHtml = '';
    if (state.view === 'list') viewHtml = renderListView(filtered, projectMap, taskMap);
    else if (state.view === 'kanban') viewHtml = renderKanbanView(filtered, projectMap);
    else viewHtml = renderTaskCalendarView(filtered);

    container.innerHTML = `
      <div class="module-header">
        <div>
          <h1 class="page-title">Universal Task Management</h1>
          <div class="module-meta">
            <span class="badge badge-neutral">${allTasks.length} total</span>
            <span class="badge badge-primary">${allTasks.filter((t) => t.status !== 'Completed' && t.status !== 'Cancelled').length} open</span>
            <span class="badge badge-success">${allTasks.filter((t) => t.status === 'Completed').length} completed</span>
          </div>
        </div>
        <div class="hero-actions">
          <div class="tab-bar">
            <button type="button" class="tab-btn ${state.view === 'list' ? 'active' : ''}" data-task-view="list">List</button>
            <button type="button" class="tab-btn ${state.view === 'kanban' ? 'active' : ''}" data-task-view="kanban">Kanban</button>
            <button type="button" class="tab-btn ${state.view === 'calendar' ? 'active' : ''}" data-task-view="calendar">Calendar</button>
          </div>
          <button type="button" class="btn btn-primary" id="btn-new-task">
            <i data-lucide="plus"></i><span>New Task</span>
          </button>
        </div>
      </div>

      <div class="filter-toolbar">
        <div class="filter-controls">
          <input class="filter-input" id="tf-filter-search" type="text" placeholder="Search tasks, notes, tags..." value="${esc(state.search)}" />
          <select class="filter-select" id="tf-filter-status">
            <option value="All">All Statuses</option>
            ${cfg.TASK_STATUSES.map((s) => `<option value="${s}" ${state.status === s ? 'selected' : ''}>${s}</option>`).join('')}
          </select>
          <select class="filter-select" id="tf-filter-priority">
            <option value="All">All Priorities</option>
            ${cfg.TASK_PRIORITIES.map((p) => `<option value="${p}" ${state.priority === p ? 'selected' : ''}>${p}</option>`).join('')}
          </select>
          <select class="filter-select" id="tf-filter-category">
            <option value="All">All Categories</option>
            ${cfg.CATEGORIES.map((c) => `<option value="${esc(c)}" ${state.category === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}
          </select>
          <select class="filter-select" id="tf-filter-project">
            <option value="All">All Projects</option>
            ${projects.map((p) => `<option value="${esc(p.id)}" ${state.projectId === p.id ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}
          </select>
        </div>
      </div>

      ${bulkBarHtml}
      ${viewHtml}
    `;

    // Bind header & view switchers
    container.querySelector('#btn-new-task').addEventListener('click', () => openTaskModal(null));
    container.querySelectorAll('[data-task-view]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.view = btn.dataset.taskView;
        renderTasks(container);
        if (root.lucide) root.lucide.createIcons();
      });
    });

    // Bind filters
    container.querySelector('#tf-filter-search').addEventListener('input', (e) => {
      state.search = e.target.value;
      renderTasks(container);
      const el = container.querySelector('#tf-filter-search');
      if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); }
    });
    container.querySelector('#tf-filter-status').addEventListener('change', (e) => {
      state.status = e.target.value;
      renderTasks(container);
    });
    container.querySelector('#tf-filter-priority').addEventListener('change', (e) => {
      state.priority = e.target.value;
      renderTasks(container);
    });
    container.querySelector('#tf-filter-category').addEventListener('change', (e) => {
      state.category = e.target.value;
      renderTasks(container);
    });
    container.querySelector('#tf-filter-project').addEventListener('change', (e) => {
      state.projectId = e.target.value;
      renderTasks(container);
    });

    // Bind selection checkboxes & bulk actions
    container.querySelectorAll('[data-select-task]').forEach((cb) => {
      cb.addEventListener('change', () => {
        if (cb.checked) state.selectedIds.add(cb.dataset.selectTask);
        else state.selectedIds.delete(cb.dataset.selectTask);
        renderTasks(container);
      });
    });

    container.querySelector('#bulk-clear-btn')?.addEventListener('click', () => {
      state.selectedIds.clear();
      renderTasks(container);
    });
    container.querySelector('#bulk-complete-btn')?.addEventListener('click', async () => {
      for (const id of Array.from(state.selectedIds)) {
        const t = taskMap.get(id);
        if (t) await handleStatusTransition(t, 'Completed');
      }
      state.selectedIds.clear();
      PersonalOS.components.toast.show('Selected tasks marked Completed.', 'success');
    });
    container.querySelector('#bulk-inprogress-btn')?.addEventListener('click', async () => {
      for (const id of Array.from(state.selectedIds)) {
        await PersonalOS.core.db.update('Tasks', id, { status: 'In Progress' });
      }
      state.selectedIds.clear();
      PersonalOS.components.toast.show('Selected tasks set to In Progress.', 'success');
    });
    container.querySelector('#bulk-delete-btn')?.addEventListener('click', () => {
      const count = state.selectedIds.size;
      PersonalOS.components.modal.confirm({
        title: `Delete ${count} Task(s)?`,
        message: 'Selected tasks will be soft-deleted and removed from active views.',
        confirmLabel: 'Delete Tasks',
        danger: true,
        onConfirm: async () => {
          for (const id of Array.from(state.selectedIds)) {
            await PersonalOS.core.db.softDelete('Tasks', id);
          }
          state.selectedIds.clear();
          PersonalOS.components.toast.show(`${count} task(s) deleted.`, 'warning');
        }
      });
    });

    // Bind row & card actions
    container.querySelectorAll('[data-task-done]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const t = taskMap.get(btn.dataset.taskDone);
        if (t) {
          await handleStatusTransition(t, 'Completed');
          PersonalOS.components.toast.show('Task completed.', 'success');
        }
      });
    });
    container.querySelectorAll('[data-task-reopen]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        await PersonalOS.core.db.update('Tasks', btn.dataset.taskReopen, { status: 'In Progress' });
        PersonalOS.components.toast.show('Task reopened.', 'info');
      });
    });
    container.querySelectorAll('[data-task-edit]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const t = taskMap.get(btn.dataset.taskEdit);
        if (t) openTaskModal(t);
      });
    });
    container.querySelectorAll('[data-task-del]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const t = taskMap.get(btn.dataset.taskDel);
        if (!t) return;
        PersonalOS.components.modal.confirm({
          title: 'Delete Task?',
          message: `Are you sure you want to delete "${t.title}"?`,
          confirmLabel: 'Delete',
          danger: true,
          onConfirm: async () => {
            await PersonalOS.core.db.softDelete('Tasks', t.id);
            PersonalOS.components.toast.show('Task deleted.', 'warning');
          }
        });
      });
    });

    container.querySelectorAll('[data-kanban-move]').forEach((sel) => {
      sel.addEventListener('change', async () => {
        const t = taskMap.get(sel.dataset.kanbanMove);
        if (t) {
          await handleStatusTransition(t, sel.value);
          PersonalOS.components.toast.show(`Moved to ${sel.value}.`, 'success');
        }
      });
    });

    container.querySelector('#tcal-prev')?.addEventListener('click', () => {
      state.calMonth -= 1;
      if (state.calMonth < 0) { state.calMonth = 11; state.calYear -= 1; }
      renderTasks(container);
    });
    container.querySelector('#tcal-next')?.addEventListener('click', () => {
      state.calMonth += 1;
      if (state.calMonth > 11) { state.calMonth = 0; state.calYear += 1; }
      renderTasks(container);
    });

    if (root.lucide && typeof root.lucide.createIcons === 'function') {
      root.lucide.createIcons();
    }
  }

  PersonalOS.modules.tasks = {
    render: renderTasks,
    openTaskModal,
    computeNextRecurringDate
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = PersonalOS.modules.tasks;
  }
})(typeof window !== 'undefined' ? window : globalThis);
