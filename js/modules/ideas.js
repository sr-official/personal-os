/* Personal OS — Ideas & Future Opportunities Module (Milestone 3) */
(function (root) {
  'use strict';

  const PersonalOS = (root.PersonalOS = root.PersonalOS || {});
  PersonalOS.modules = PersonalOS.modules || {};

  const state = {
    search: '',
    status: 'All',
    category: 'All'
  };

  async function promoteIdeaToTask(idea) {
    const today = PersonalOS.utils.date.getISODateToday();
    const task = await PersonalOS.core.db.create('Tasks', {
      title: idea.title,
      category: idea.category || 'Personal',
      priority: idea.priority || 'Medium',
      status: 'Not Started',
      startDate: today,
      dueDate: idea.targetDate || today,
      recurrence: 'None',
      subtasks: [],
      tags: ['from-idea'],
      notes: idea.description || ''
    });
    await PersonalOS.core.db.update('Ideas', idea.id, {
      status: 'Promoted',
      promotedToType: 'Task',
      promotedToId: task.id
    });
    return task;
  }

  async function promoteIdeaToEvent(idea) {
    const today = PersonalOS.utils.date.getISODateToday();
    const ev = await PersonalOS.core.db.create('Events', {
      title: idea.title,
      eventType: 'Event',
      category: idea.category || 'Personal',
      startDate: idea.targetDate || today,
      startTime: '10:00',
      endTime: '11:00',
      recurrence: 'None',
      projectId: '',
      notes: idea.description || ''
    });
    await PersonalOS.core.db.update('Ideas', idea.id, {
      status: 'Promoted',
      promotedToType: 'Event',
      promotedToId: ev.id
    });
    return ev;
  }

  async function promoteIdeaToProject(idea) {
    const today = PersonalOS.utils.date.getISODateToday();
    const proj = await PersonalOS.core.db.create('Projects', {
      name: idea.title,
      description: idea.description || '',
      category: idea.category || 'Personal',
      status: 'Planning',
      priority: idea.priority || 'Medium',
      startDate: today,
      targetDate: idea.targetDate || null
    });
    await PersonalOS.core.db.update('Ideas', idea.id, {
      status: 'Promoted',
      promotedToType: 'Project',
      promotedToId: proj.id
    });
    return proj;
  }

  function openIdeaModal(existing = null) {
    const esc = PersonalOS.utils.escapeHtml;
    const cfg = PersonalOS.CONFIG;
    const idea = existing || {
      title: '',
      description: '',
      category: cfg.CATEGORIES[0],
      priority: 'Medium',
      status: 'Captured',
      targetDate: '',
      tags: []
    };

    PersonalOS.components.modal.open({
      title: existing ? 'Edit Idea / Opportunity' : 'Capture Idea or Future Activity',
      maxWidth: '540px',
      bodyHtml: `
        <form id="idea-editor-form">
          <div class="form-group">
            <label class="form-label" for="if-title">Title</label>
            <input class="form-input" id="if-title" type="text" required value="${esc(idea.title)}" placeholder="e.g., Inter-University HR Policy Debate or Scholarship Essay Draft" />
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="if-category">Category</label>
              <select class="form-select" id="if-category">
                ${cfg.CATEGORIES.map((c) => `<option value="${esc(c)}" ${idea.category === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label" for="if-status">Stage</label>
              <select class="form-select" id="if-status">
                ${cfg.IDEA_STATUSES.map((s) => `<option value="${s}" ${idea.status === s ? 'selected' : ''}>${s}</option>`).join('')}
              </select>
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="if-priority">Potential Impact / Priority</label>
              <select class="form-select" id="if-priority">
                ${cfg.TASK_PRIORITIES.map((p) => `<option value="${p}" ${idea.priority === p ? 'selected' : ''}>${p}</option>`).join('')}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label" for="if-target">Planned Future Date (Optional)</label>
              <input class="form-input" id="if-target" type="date" value="${esc(idea.targetDate || '')}" />
            </div>
          </div>
          <div class="form-group" style="margin-bottom:0;">
            <label class="form-label" for="if-desc">Concept, Rationale &amp; Next Step</label>
            <textarea class="form-textarea" id="if-desc" placeholder="Outline the opportunity, resources needed, or stakeholders...">${esc(idea.description || '')}</textarea>
          </div>
        </form>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" id="if-cancel">Cancel</button>
        <button type="submit" form="idea-editor-form" class="btn btn-primary">${existing ? 'Save Changes' : 'Save Idea'}</button>
      `,
      onMount: (el, close) => {
        el.querySelector('#if-cancel').addEventListener('click', close);
        el.querySelector('#idea-editor-form').addEventListener('submit', async (e) => {
          e.preventDefault();
          const title = PersonalOS.utils.sanitizeText(el.querySelector('#if-title').value, 220);
          if (!title) return;
          const payload = {
            title,
            category: el.querySelector('#if-category').value,
            status: el.querySelector('#if-status').value,
            priority: el.querySelector('#if-priority').value,
            targetDate: el.querySelector('#if-target').value || null,
            description: PersonalOS.utils.sanitizeText(el.querySelector('#if-desc').value, 2000)
          };
          if (existing) {
            await PersonalOS.core.db.update('Ideas', existing.id, payload);
            PersonalOS.components.toast.show('Idea updated.', 'success');
          } else {
            await PersonalOS.core.db.create('Ideas', payload);
            PersonalOS.components.toast.show('Idea captured.', 'success');
          }
          close();
        });
      }
    });
  }

  async function renderIdeas(container) {
    const esc = PersonalOS.utils.escapeHtml;
    const cfg = PersonalOS.CONFIG;
    const ideas = await PersonalOS.core.db.getAll('Ideas');

    const q = state.search.trim().toLowerCase();
    const filtered = ideas.filter((i) => {
      if (state.status !== 'All' && i.status !== state.status) return false;
      if (state.category !== 'All' && i.category !== state.category) return false;
      if (q && !`${i.title} ${i.description || ''} ${i.category || ''}`.toLowerCase().includes(q)) return false;
      return true;
    });

    container.innerHTML = `
      <div class="module-header">
        <div>
          <h1 class="page-title">Ideas &amp; Future Opportunities</h1>
          <div class="module-meta">
            <span class="badge badge-neutral">${ideas.length} total ideas</span>
            <span class="badge badge-primary">${ideas.filter((i) => i.status === 'Planned' || i.status === 'Exploring').length} exploring/planned</span>
            <span class="badge badge-success">${ideas.filter((i) => i.status === 'Promoted').length} promoted</span>
          </div>
        </div>
        <button type="button" class="btn btn-primary" id="btn-new-idea">
          <i data-lucide="plus"></i><span>Capture Idea</span>
        </button>
      </div>

      <div class="filter-toolbar">
        <div class="filter-controls">
          <input class="filter-input" id="if-search" type="text" placeholder="Search ideas &amp; opportunities..." value="${esc(state.search)}" />
          <select class="filter-select" id="if-filter-status">
            <option value="All">All Stages</option>
            ${cfg.IDEA_STATUSES.map((s) => `<option value="${s}" ${state.status === s ? 'selected' : ''}>${s}</option>`).join('')}
          </select>
          <select class="filter-select" id="if-filter-category">
            <option value="All">All Categories</option>
            ${cfg.CATEGORIES.map((c) => `<option value="${esc(c)}" ${state.category === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}
          </select>
        </div>
      </div>

      ${
        filtered.length === 0
          ? `<div class="card">
               <div class="empty-state">
                 <div class="empty-state-icon"><i data-lucide="lightbulb"></i></div>
                 <div class="empty-state-title">No ideas captured yet</div>
                 <p class="empty-state-desc">Store future initiatives, scholarship ideas, or event concepts here and promote them into Tasks, Calendar activities, or Projects in one click.</p>
                 <button type="button" class="btn btn-primary" id="btn-empty-idea" style="margin-top:8px;">Capture First Idea</button>
               </div>
             </div>`
          : `<div class="projects-grid">
              ${filtered
                .map(
                  (idea) => `
                  <div class="project-card">
                    <div class="project-card-top">
                      <div>
                        <div style="font-weight:600; font-size:0.9375rem;">${esc(idea.title)}</div>
                        <div class="module-meta" style="margin-top:4px;">
                          <span class="badge badge-neutral">${esc(idea.category || 'General')}</span>
                          <span class="badge badge-warning">${esc(idea.priority || 'Medium')}</span>
                        </div>
                      </div>
                      <span class="badge ${idea.status === 'Promoted' ? 'badge-success' : 'badge-primary'}">${esc(idea.status || 'Captured')}</span>
                    </div>
                    <p class="text-xs text-secondary">${esc(idea.description || 'No details recorded.')}</p>
                    ${
                      idea.targetDate
                        ? `<div class="text-xs text-muted">Planned Window: ${esc(PersonalOS.utils.date.formatShortDate(idea.targetDate))}</div>`
                        : ''
                    }
                    ${
                      idea.promotedToType
                        ? `<div class="text-xs" style="color:var(--status-success);">Promoted to ${esc(idea.promotedToType)}</div>`
                        : ''
                    }
                    <div style="display:flex; flex-wrap:wrap; gap:6px; margin-top:auto; padding-top:8px; border-top:1px solid var(--border-subtle);">
                      <button type="button" class="btn btn-secondary" data-promote-task="${esc(idea.id)}" title="Convert to Task">&rarr; Task</button>
                      <button type="button" class="btn btn-secondary" data-promote-event="${esc(idea.id)}" title="Schedule on Calendar">&rarr; Event</button>
                      <button type="button" class="btn btn-secondary" data-promote-project="${esc(idea.id)}" title="Convert to Project">&rarr; Project</button>
                      <div style="margin-left:auto; display:flex; gap:4px;">
                        <button type="button" class="btn-icon" data-idea-edit="${esc(idea.id)}" aria-label="Edit Idea"><i data-lucide="pencil"></i></button>
                        <button type="button" class="btn-icon" data-idea-del="${esc(idea.id)}" aria-label="Delete Idea"><i data-lucide="trash-2"></i></button>
                      </div>
                    </div>
                  </div>
                `
                )
                .join('')}
            </div>`
      }
    `;

    container.querySelector('#btn-new-idea').addEventListener('click', () => openIdeaModal(null));
    container.querySelector('#btn-empty-idea')?.addEventListener('click', () => openIdeaModal(null));

    container.querySelector('#if-search').addEventListener('input', (e) => {
      state.search = e.target.value;
      renderIdeas(container);
      const el = container.querySelector('#if-search');
      if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); }
    });
    container.querySelector('#if-filter-status').addEventListener('change', (e) => {
      state.status = e.target.value;
      renderIdeas(container);
    });
    container.querySelector('#if-filter-category').addEventListener('change', (e) => {
      state.category = e.target.value;
      renderIdeas(container);
    });

    container.querySelectorAll('[data-promote-task]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const idea = ideas.find((x) => x.id === btn.dataset.promoteTask);
        if (!idea) return;
        await promoteIdeaToTask(idea);
        PersonalOS.components.toast.show('Idea promoted to a Task.', 'success');
      });
    });

    container.querySelectorAll('[data-promote-event]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const idea = ideas.find((x) => x.id === btn.dataset.promoteEvent);
        if (!idea) return;
        await promoteIdeaToEvent(idea);
        PersonalOS.components.toast.show('Idea scheduled as a Calendar Event.', 'success');
      });
    });

    container.querySelectorAll('[data-promote-project]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const idea = ideas.find((x) => x.id === btn.dataset.promoteProject);
        if (!idea) return;
        await promoteIdeaToProject(idea);
        PersonalOS.components.toast.show('Idea promoted to a Project.', 'success');
      });
    });

    container.querySelectorAll('[data-idea-edit]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idea = ideas.find((x) => x.id === btn.dataset.ideaEdit);
        if (idea) openIdeaModal(idea);
      });
    });

    container.querySelectorAll('[data-idea-del]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idea = ideas.find((x) => x.id === btn.dataset.ideaDel);
        if (!idea) return;
        PersonalOS.components.modal.confirm({
          title: 'Delete Idea?',
          message: `Remove "${idea.title}"?`,
          confirmLabel: 'Delete',
          danger: true,
          onConfirm: async () => {
            await PersonalOS.core.db.softDelete('Ideas', idea.id);
            PersonalOS.components.toast.show('Idea deleted.', 'warning');
          }
        });
      });
    });

    if (root.lucide) root.lucide.createIcons();
  }

  PersonalOS.modules.ideas = {
    render: renderIdeas,
    openIdeaModal,
    promoteIdeaToTask,
    promoteIdeaToEvent,
    promoteIdeaToProject
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = PersonalOS.modules.ideas;
  }
})(typeof window !== 'undefined' ? window : globalThis);
