/* Personal OS — Reminders & Full Activity History Service (Milestone 3) */
(function (root) {
  'use strict';

  const PersonalOS = (root.PersonalOS = root.PersonalOS || {});
  PersonalOS.modules = PersonalOS.modules || {};

  function snoozeDateByOneDay(dateStr) {
    const base = dateStr ? new Date(dateStr + 'T00:00:00') : new Date();
    if (Number.isNaN(base.getTime())) return PersonalOS.utils.date.getISODateToday();
    base.setDate(base.getDate() + 1);
    const y = base.getFullYear();
    const m = String(base.getMonth() + 1).padStart(2, '0');
    const d = String(base.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function openReminderModal(existing = null) {
    const esc = PersonalOS.utils.escapeHtml;
    const cfg = PersonalOS.CONFIG;
    const today = PersonalOS.utils.date.getISODateToday();
    const rem = existing || {
      title: '',
      category: cfg.CATEGORIES[0],
      remindAt: today,
      remindTime: '09:00',
      priority: 'Medium',
      status: 'Active',
      notes: ''
    };

    PersonalOS.components.modal.open({
      title: existing ? 'Edit Reminder' : 'New Reminder',
      maxWidth: '480px',
      bodyHtml: `
        <form id="reminder-form">
          <div class="form-group">
            <label class="form-label" for="rf-title">Reminder</label>
            <input class="form-input" id="rf-title" type="text" required value="${esc(rem.title)}" placeholder="e.g., Submit HRM assignment or Revise 20 English words" />
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="rf-date">Date (Asia/Dhaka)</label>
              <input class="form-input" id="rf-date" type="date" required value="${esc(rem.remindAt || today)}" />
            </div>
            <div class="form-group">
              <label class="form-label" for="rf-time">Time</label>
              <input class="form-input" id="rf-time" type="time" value="${esc(rem.remindTime || '09:00')}" />
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="rf-category">Category</label>
              <select class="form-select" id="rf-category">
                ${cfg.CATEGORIES.map((c) => `<option value="${esc(c)}" ${rem.category === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label" for="rf-priority">Priority</label>
              <select class="form-select" id="rf-priority">
                ${cfg.TASK_PRIORITIES.map((p) => `<option value="${p}" ${rem.priority === p ? 'selected' : ''}>${p}</option>`).join('')}
              </select>
            </div>
          </div>
          <div class="form-group" style="margin-bottom:0;">
            <label class="form-label" for="rf-notes">Notes</label>
            <textarea class="form-textarea" id="rf-notes" placeholder="Optional details...">${esc(rem.notes || '')}</textarea>
          </div>
        </form>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" id="rf-cancel">Cancel</button>
        <button type="submit" form="reminder-form" class="btn btn-primary">${existing ? 'Update Reminder' : 'Save Reminder'}</button>
      `,
      onMount: (el, close) => {
        el.querySelector('#rf-cancel').addEventListener('click', close);
        el.querySelector('#reminder-form').addEventListener('submit', async (e) => {
          e.preventDefault();
          const title = PersonalOS.utils.sanitizeText(el.querySelector('#rf-title').value, 220);
          if (!title) return;
          const payload = {
            title,
            remindAt: el.querySelector('#rf-date').value,
            remindTime: el.querySelector('#rf-time').value,
            category: el.querySelector('#rf-category').value,
            priority: el.querySelector('#rf-priority').value,
            status: existing ? existing.status : 'Active',
            notes: PersonalOS.utils.sanitizeText(el.querySelector('#rf-notes').value, 1000)
          };
          if (existing) {
            await PersonalOS.core.db.update('Reminders', existing.id, payload);
            PersonalOS.components.toast.show('Reminder updated.', 'success');
          } else {
            await PersonalOS.core.db.create('Reminders', payload);
            PersonalOS.components.toast.show('Reminder created.', 'success');
          }
          close();
        });
      }
    });
  }

  async function openRemindersCenter() {
    const esc = PersonalOS.utils.escapeHtml;
    const reminders = await PersonalOS.core.db.getAll('Reminders');
    const active = reminders.filter((r) => r.status === 'Active' || r.status === 'Snoozed');
    const completed = reminders.filter((r) => r.status === 'Completed' || r.status === 'Dismissed');

    PersonalOS.components.modal.open({
      title: `Reminders (${active.length} Active)`,
      maxWidth: '580px',
      bodyHtml: `
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px;">
          <span class="text-xs text-muted">Timezone: ${esc(PersonalOS.utils.date.getActiveTimezone())}</span>
          <button type="button" class="btn btn-primary" id="rc-add-btn">+ Add Reminder</button>
        </div>
        ${
          reminders.length === 0
            ? `<div class="empty-state"><p class="empty-state-desc">No reminders set. Add reminders for deadlines, meetings, or IELTS study blocks.</p></div>`
            : `<div class="record-list" style="border:1px solid var(--border-subtle); border-radius:var(--radius-md);">
                ${[...active, ...completed]
                  .map(
                    (r) => `
                    <div class="record-row">
                      <div class="record-main">
                        <div class="record-title" style="${r.status === 'Completed' ? 'text-decoration:line-through;color:var(--text-muted);' : ''}">${esc(r.title)}</div>
                        <div class="record-sub">${esc(PersonalOS.utils.date.formatShortDate(r.remindAt))} ${esc(r.remindTime || '')} • ${esc(r.category || 'General')} • ${esc(r.status)}</div>
                      </div>
                      <div style="display:flex; gap:6px;">
                        ${
                          r.status !== 'Completed'
                            ? `<button type="button" class="btn btn-secondary" data-rem-done="${esc(r.id)}" title="Mark Done">Done</button>
                               <button type="button" class="btn btn-ghost" data-rem-snooze="${esc(r.id)}" title="Snooze +1 day">+1d</button>`
                            : ''
                        }
                        <button type="button" class="btn-icon" data-rem-del="${esc(r.id)}" aria-label="Delete reminder"><i data-lucide="trash-2"></i></button>
                      </div>
                    </div>
                  `
                  )
                  .join('')}
              </div>`
        }
      `,
      onMount: (el) => {
        el.querySelector('#rc-add-btn').addEventListener('click', () => openReminderModal(null));
        el.querySelectorAll('[data-rem-done]').forEach((btn) => {
          btn.addEventListener('click', async () => {
            await PersonalOS.core.db.update('Reminders', btn.dataset.remDone, { status: 'Completed' });
            openRemindersCenter();
          });
        });
        el.querySelectorAll('[data-rem-snooze]').forEach((btn) => {
          btn.addEventListener('click', async () => {
            const found = reminders.find((r) => r.id === btn.dataset.remSnooze);
            if (!found) return;
            await PersonalOS.core.db.update('Reminders', found.id, {
              remindAt: snoozeDateByOneDay(found.remindAt),
              status: 'Snoozed'
            });
            PersonalOS.components.toast.show('Reminder snoozed by 1 day.', 'info');
            openRemindersCenter();
          });
        });
        el.querySelectorAll('[data-rem-del]').forEach((btn) => {
          btn.addEventListener('click', async () => {
            await PersonalOS.core.db.softDelete('Reminders', btn.dataset.remDel);
            openRemindersCenter();
          });
        });
      }
    });
  }

  async function openActivityHistoryModal() {
    const esc = PersonalOS.utils.escapeHtml;
    const activities = await PersonalOS.core.db.getAll('ActivityLogs');
    const entityTypes = Array.from(new Set(activities.map((a) => a.entityType).filter(Boolean))).sort();

    PersonalOS.components.modal.open({
      title: `Activity History (${activities.length} Events)`,
      maxWidth: '640px',
      bodyHtml: `
        <div class="filter-controls" style="margin-bottom:12px;">
          <input class="filter-input" id="ah-search" type="text" placeholder="Filter activity log..." style="flex:1;" />
          <select class="filter-select" id="ah-entity">
            <option value="All">All Modules</option>
            ${entityTypes.map((t) => `<option value="${esc(t)}">${esc(t)}</option>`).join('')}
          </select>
        </div>
        <div id="ah-list" style="max-height:380px; overflow-y:auto; border:1px solid var(--border-subtle); border-radius:var(--radius-md);"></div>
      `,
      onMount: (el) => {
        const searchEl = el.querySelector('#ah-search');
        const entityEl = el.querySelector('#ah-entity');
        const listEl = el.querySelector('#ah-list');

        const renderList = () => {
          const q = searchEl.value.trim().toLowerCase();
          const ent = entityEl.value;
          const rows = activities.filter((a) => {
            if (ent !== 'All' && a.entityType !== ent) return false;
            if (q && !`${a.summary || ''} ${a.entityType || ''} ${a.action || ''}`.toLowerCase().includes(q)) return false;
            return true;
          });

          if (rows.length === 0) {
            listEl.innerHTML = `<div class="empty-state"><p class="empty-state-desc">No activity records match your filter.</p></div>`;
            return;
          }

          listEl.innerHTML = rows
            .slice(0, 100)
            .map(
              (a) => `
              <div class="record-row">
                <div class="record-main">
                  <div class="record-title">${esc(a.summary)}</div>
                  <div class="record-sub">${esc(a.entityType)} • ${esc(PersonalOS.utils.date.formatDateTime(a.createdAt))}</div>
                </div>
                <span class="badge badge-neutral">${esc(a.action)}</span>
              </div>
            `
            )
            .join('');
        };

        searchEl.addEventListener('input', renderList);
        entityEl.addEventListener('change', renderList);
        renderList();
      }
    });
  }

  PersonalOS.modules.reminders = {
    openReminderModal,
    openRemindersCenter,
    openActivityHistoryModal,
    snoozeDateByOneDay
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = PersonalOS.modules.reminders;
  }
})(typeof window !== 'undefined' ? window : globalThis);
