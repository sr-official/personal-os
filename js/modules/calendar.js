/* Personal OS — Calendar & Future Planning Module (Daily, Weekly, Monthly, Yearly — Asia/Dhaka) */
(function (root) {
  'use strict';

  const PersonalOS = (root.PersonalOS = root.PersonalOS || {});
  PersonalOS.modules = PersonalOS.modules || {};

  const state = {
    view: 'month', // 'day' | 'week' | 'month' | 'year'
    anchorDate: PersonalOS.utils && PersonalOS.utils.date ? PersonalOS.utils.date.getISODateToday() : new Date().toISOString().slice(0, 10)
  };

  function parseIso(iso) {
    const [y, m, d] = iso.split('-').map(Number);
    return new Date(y, m - 1, d);
  }

  function toIso(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function shiftAnchor(delta) {
    const d = parseIso(state.anchorDate);
    if (state.view === 'day') d.setDate(d.getDate() + delta);
    else if (state.view === 'week') d.setDate(d.getDate() + delta * 7);
    else if (state.view === 'month') d.setMonth(d.getMonth() + delta);
    else d.setFullYear(d.getFullYear() + delta);
    state.anchorDate = toIso(d);
  }

  async function openEventModal(existing = null, defaultDate = state.anchorDate) {
    const esc = PersonalOS.utils.escapeHtml;
    const cfg = PersonalOS.CONFIG;
    const projects = await PersonalOS.core.db.getAll('Projects');
    const ev = existing || {
      title: '',
      eventType: 'Meeting',
      category: cfg.CATEGORIES[0],
      startDate: defaultDate,
      startTime: '10:00',
      endTime: '11:00',
      recurrence: 'None',
      projectId: '',
      reminder: true,
      notes: ''
    };

    PersonalOS.components.modal.open({
      title: existing ? 'Edit Scheduled Item' : 'Schedule Calendar Activity',
      maxWidth: '540px',
      bodyHtml: `
        <form id="cal-event-form">
          <div class="form-group">
            <label class="form-label" for="ev-title">Title</label>
            <input class="form-input" id="ev-title" type="text" required value="${esc(ev.title)}" placeholder="e.g., PBC Executive Meeting or English Speaking Session" />
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="ev-type">Activity Type</label>
              <select class="form-select" id="ev-type">
                ${cfg.EVENT_TYPES.map((t) => `<option value="${t}" ${ev.eventType === t ? 'selected' : ''}>${t}</option>`).join('')}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label" for="ev-category">Category</label>
              <select class="form-select" id="ev-category">
                ${cfg.CATEGORIES.map((c) => `<option value="${esc(c)}" ${ev.category === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}
              </select>
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="ev-date">Date (Asia/Dhaka)</label>
              <input class="form-input" id="ev-date" type="date" required value="${esc(ev.startDate || defaultDate)}" />
            </div>
            <div class="form-group">
              <label class="form-label" for="ev-recurrence">Recurrence</label>
              <select class="form-select" id="ev-recurrence">
                ${cfg.RECURRENCE_OPTIONS.map((r) => `<option value="${r}" ${(ev.recurrence || 'None') === r ? 'selected' : ''}>${r}</option>`).join('')}
              </select>
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="ev-start-time">Start Time</label>
              <input class="form-input" id="ev-start-time" type="time" value="${esc(ev.startTime || '10:00')}" />
            </div>
            <div class="form-group">
              <label class="form-label" for="ev-end-time">End Time</label>
              <input class="form-input" id="ev-end-time" type="time" value="${esc(ev.endTime || '11:00')}" />
            </div>
          </div>
          <div class="form-group">
            <label class="form-label" for="ev-project">Link to Project</label>
            <select class="form-select" id="ev-project">
              <option value="">— None —</option>
              ${projects.map((p) => `<option value="${esc(p.id)}" ${ev.projectId === p.id ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}
            </select>
          </div>
          <div class="form-group" style="margin-bottom:0;">
            <label class="form-label" for="ev-notes">Notes</label>
            <textarea class="form-textarea" id="ev-notes" placeholder="Agenda, venue, or study plan...">${esc(ev.notes || '')}</textarea>
          </div>
        </form>
      `,
      footerHtml: `
        ${existing ? `<button type="button" class="btn btn-danger" id="ev-delete" style="margin-right:auto;">Delete</button>` : ''}
        <button type="button" class="btn btn-secondary" id="ev-cancel">Cancel</button>
        <button type="submit" form="cal-event-form" class="btn btn-primary">${existing ? 'Update' : 'Schedule'}</button>
      `,
      onMount: (el, close) => {
        el.querySelector('#ev-cancel').addEventListener('click', close);
        el.querySelector('#ev-delete')?.addEventListener('click', () => {
          PersonalOS.components.modal.confirm({
            title: 'Delete Scheduled Activity?',
            message: `Remove "${ev.title}" from your calendar?`,
            confirmLabel: 'Delete',
            danger: true,
            onConfirm: async () => {
              await PersonalOS.core.db.softDelete('Events', ev.id);
              PersonalOS.components.toast.show('Activity deleted.', 'warning');
            }
          });
        });

        el.querySelector('#cal-event-form').addEventListener('submit', async (e) => {
          e.preventDefault();
          const title = PersonalOS.utils.sanitizeText(el.querySelector('#ev-title').value, 200);
          if (!title) return;
          const payload = {
            title,
            eventType: el.querySelector('#ev-type').value,
            category: el.querySelector('#ev-category').value,
            startDate: el.querySelector('#ev-date').value,
            startTime: el.querySelector('#ev-start-time').value,
            endTime: el.querySelector('#ev-end-time').value,
            recurrence: el.querySelector('#ev-recurrence').value,
            projectId: el.querySelector('#ev-project').value,
            notes: PersonalOS.utils.sanitizeText(el.querySelector('#ev-notes').value, 2000)
          };
          if (existing) {
            await PersonalOS.core.db.update('Events', existing.id, payload);
            PersonalOS.components.toast.show('Calendar item updated.', 'success');
          } else {
            await PersonalOS.core.db.create('Events', payload);
            PersonalOS.components.toast.show('Activity scheduled.', 'success');
          }
          close();
        });
      }
    });
  }

  function buildUnifiedItems(events, tasks, milestones) {
    const items = [];
    for (const ev of events) {
      items.push({
        id: ev.id,
        kind: 'event',
        title: ev.title,
        date: ev.startDate,
        time: ev.startTime || '',
        pillClass: ev.eventType === 'English Practice' ? 'type-english' : '',
        subtitle: `${ev.eventType || 'Event'}${ev.startTime ? ` • ${ev.startTime}` : ''}`,
        raw: ev
      });
    }
    for (const t of tasks) {
      if (t.dueDate && t.status !== 'Cancelled') {
        items.push({
          id: t.id,
          kind: 'task',
          title: `Task: ${t.title}`,
          date: t.dueDate,
          time: '',
          pillClass: 'type-task',
          subtitle: `Due • ${t.priority} • ${t.status}`,
          raw: t
        });
      }
    }
    for (const m of milestones) {
      if (m.dueDate) {
        items.push({
          id: m.id,
          kind: 'milestone',
          title: `Milestone: ${m.title}`,
          date: m.dueDate,
          time: '',
          pillClass: 'type-milestone',
          subtitle: `Milestone • ${m.status}`,
          raw: m
        });
      }
    }
    return items;
  }

  async function renderCalendar(container) {
    const esc = PersonalOS.utils.escapeHtml;
    const todayIso = PersonalOS.utils.date.getISODateToday();
    const anchor = parseIso(state.anchorDate);

    const [events, tasks, milestones] = await Promise.all([
      PersonalOS.core.db.getAll('Events'),
      PersonalOS.core.db.getAll('Tasks'),
      PersonalOS.core.db.getAll('Milestones')
    ]);
    const unified = buildUnifiedItems(events, tasks, milestones);

    let heading = '';
    let bodyHtml = '';

    if (state.view === 'day') {
      heading = new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }).format(anchor);
      const dayItems = unified.filter((i) => i.date === state.anchorDate).sort((a, b) => a.time.localeCompare(b.time));
      bodyHtml = `
        <div class="card">
          <div class="card-header">
            <h2 class="card-title">Schedule for ${esc(heading)} (${dayItems.length} items)</h2>
            <button type="button" class="btn btn-secondary" data-cal-add-date="${esc(state.anchorDate)}">+ Add on this day</button>
          </div>
          ${
            dayItems.length === 0
              ? `<div class="empty-state"><p class="empty-state-desc">No events, study sessions, or deadlines scheduled for this day.</p></div>`
              : `<div class="record-list">
                  ${dayItems
                    .map(
                      (i) => `
                      <div class="record-row">
                        <div class="record-main">
                          <div class="record-title">${esc(i.title)}</div>
                          <div class="record-sub">${esc(i.subtitle)}</div>
                        </div>
                        ${i.kind === 'event' ? `<button type="button" class="btn btn-secondary" data-cal-edit-ev="${esc(i.id)}">Edit</button>` : `<span class="badge badge-neutral">${esc(i.kind)}</span>`}
                      </div>
                    `
                    )
                    .join('')}
                </div>`
          }
        </div>
      `;
    } else if (state.view === 'week') {
      const startOfWeek = new Date(anchor);
      startOfWeek.setDate(anchor.getDate() - anchor.getDay());
      const endOfWeek = new Date(startOfWeek);
      endOfWeek.setDate(startOfWeek.getDate() + 6);
      heading = `${PersonalOS.utils.date.formatShortDate(startOfWeek)} – ${PersonalOS.utils.date.formatShortDate(endOfWeek)}`;

      const cols = [];
      for (let i = 0; i < 7; i++) {
        const d = new Date(startOfWeek);
        d.setDate(startOfWeek.getDate() + i);
        const iso = toIso(d);
        const dayLabel = new Intl.DateTimeFormat('en-US', { weekday: 'short', day: 'numeric' }).format(d);
        const dayItems = unified.filter((x) => x.date === iso);
        cols.push(`
          <div class="cal-week-col">
            <div style="display:flex; justify-content:space-between; align-items:center; border-bottom:1px solid var(--border-subtle); padding-bottom:6px;">
              <strong class="text-xs" style="${iso === todayIso ? 'color:var(--accent-primary);' : ''}">${esc(dayLabel)}</strong>
              <button type="button" class="btn-ghost text-xs" data-cal-add-date="${iso}" title="Add">+</button>
            </div>
            ${
              dayItems.length === 0
                ? `<span class="text-xs text-muted">Free</span>`
                : dayItems
                    .map(
                      (x) => `<div class="cal-pill ${x.pillClass}" ${x.kind === 'event' ? `data-cal-edit-ev="${esc(x.id)}"` : ''} style="cursor:pointer;">${esc(x.title)}</div>`
                    )
                    .join('')
            }
          </div>
        `);
      }
      bodyHtml = `<div class="cal-week-grid">${cols.join('')}</div>`;
    } else if (state.view === 'month') {
      const year = anchor.getFullYear();
      const month = anchor.getMonth();
      const first = new Date(year, month, 1);
      const startDow = first.getDay();
      const daysInMonth = new Date(year, month + 1, 0).getDate();
      heading = new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' }).format(first);

      const cells = [];
      for (let i = 0; i < startDow; i++) cells.push(`<div class="cal-cell outside"></div>`);
      for (let day = 1; day <= daysInMonth; day++) {
        const iso = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        const dayItems = unified.filter((x) => x.date === iso);
        cells.push(`
          <div class="cal-cell ${iso === todayIso ? 'today' : ''}" data-cal-day="${iso}">
            <span class="cal-day-num">${day}</span>
            ${dayItems
              .slice(0, 3)
              .map((x) => `<div class="cal-pill ${x.pillClass}" ${x.kind === 'event' ? `data-cal-edit-ev="${esc(x.id)}"` : ''}>${esc(x.title)}</div>`)
              .join('')}
            ${dayItems.length > 3 ? `<span class="text-xs text-muted">+${dayItems.length - 3} more</span>` : ''}
          </div>
        `);
      }
      bodyHtml = `
        <div class="cal-month-grid">
          ${['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => `<div class="cal-dow">${d}</div>`).join('')}
          ${cells.join('')}
        </div>
      `;
    } else {
      const year = anchor.getFullYear();
      heading = `Year Overview — ${year}`;
      const cards = [];
      for (let m = 0; m < 12; m++) {
        const prefix = `${year}-${String(m + 1).padStart(2, '0')}`;
        const mName = new Intl.DateTimeFormat('en-US', { month: 'long' }).format(new Date(year, m, 1));
        const mItems = unified.filter((x) => (x.date || '').startsWith(prefix));
        cards.push(`
          <div class="cal-year-card" data-cal-jump-month="${prefix}-01">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
              <strong>${esc(mName)}</strong>
              <span class="badge ${mItems.length > 0 ? 'badge-primary' : 'badge-neutral'}">${mItems.length}</span>
            </div>
            <div class="text-xs text-muted">
              ${mItems.filter((x) => x.kind === 'event').length} events • ${mItems.filter((x) => x.kind === 'task').length} deadlines
            </div>
          </div>
        `);
      }
      bodyHtml = `<div class="cal-year-grid">${cards.join('')}</div>`;
    }

    container.innerHTML = `
      <div class="module-header">
        <div>
          <h1 class="page-title">Calendar &amp; Scheduling</h1>
          <div class="module-meta">
            <span class="badge badge-neutral">Timezone: ${esc(PersonalOS.utils.date.getActiveTimezone())}</span>
            <span class="badge badge-primary">${events.length} events</span>
            <span class="badge badge-warning">${tasks.filter((t) => t.dueDate && t.status !== 'Completed').length} task deadlines</span>
          </div>
        </div>
        <button type="button" class="btn btn-primary" id="btn-cal-new">
          <i data-lucide="plus"></i><span>Schedule Activity</span>
        </button>
      </div>

      <div class="cal-toolbar">
        <div style="display:flex; align-items:center; gap:8px;">
          <button type="button" class="btn btn-secondary" id="cal-prev">&larr;</button>
          <button type="button" class="btn btn-secondary" id="cal-today">Today</button>
          <button type="button" class="btn btn-secondary" id="cal-next">&rarr;</button>
          <strong style="margin-left:8px;">${esc(heading)}</strong>
        </div>
        <div class="tab-bar">
          <button type="button" class="tab-btn ${state.view === 'day' ? 'active' : ''}" data-cal-view="day">Day</button>
          <button type="button" class="tab-btn ${state.view === 'week' ? 'active' : ''}" data-cal-view="week">Week</button>
          <button type="button" class="tab-btn ${state.view === 'month' ? 'active' : ''}" data-cal-view="month">Month</button>
          <button type="button" class="tab-btn ${state.view === 'year' ? 'active' : ''}" data-cal-view="year">Year</button>
        </div>
      </div>

      ${bodyHtml}
    `;

    container.querySelector('#btn-cal-new').addEventListener('click', () => openEventModal(null, state.anchorDate));
    container.querySelector('#cal-prev').addEventListener('click', () => { shiftAnchor(-1); renderCalendar(container); });
    container.querySelector('#cal-next').addEventListener('click', () => { shiftAnchor(1); renderCalendar(container); });
    container.querySelector('#cal-today').addEventListener('click', () => { state.anchorDate = todayIso; renderCalendar(container); });

    container.querySelectorAll('[data-cal-view]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.view = btn.dataset.calView;
        renderCalendar(container);
      });
    });

    container.querySelectorAll('[data-cal-add-date]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        openEventModal(null, btn.dataset.calAddDate);
      });
    });

    container.querySelectorAll('[data-cal-edit-ev]').forEach((el) => {
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        const found = events.find((ev) => ev.id === el.dataset.calEditEv);
        if (found) openEventModal(found);
      });
    });

    container.querySelectorAll('[data-cal-day]').forEach((cell) => {
      cell.addEventListener('click', () => {
        state.anchorDate = cell.dataset.calDay;
        state.view = 'day';
        renderCalendar(container);
      });
    });

    container.querySelectorAll('[data-cal-jump-month]').forEach((card) => {
      card.addEventListener('click', () => {
        state.anchorDate = card.dataset.calJumpMonth;
        state.view = 'month';
        renderCalendar(container);
      });
    });

    if (root.lucide) root.lucide.createIcons();
  }

  PersonalOS.modules.calendar = {
    render: renderCalendar,
    openEventModal
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = PersonalOS.modules.calendar;
  }
})(typeof window !== 'undefined' ? window : globalThis);
