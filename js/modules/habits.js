/* Personal OS — Habit & Routine Tracker Module (Milestone 4) */
(function (root) {
  'use strict';

  const PersonalOS = (root.PersonalOS = root.PersonalOS || {});
  PersonalOS.modules = PersonalOS.modules || {};

  function getLastNDates(n = 7) {
    const dates = [];
    const base = new Date();
    for (let i = n - 1; i >= 0; i--) {
      const d = new Date(base);
      d.setDate(base.getDate() - i);
      dates.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`);
    }
    return dates;
  }

  function openHabitModal(existing = null) {
    const esc = PersonalOS.utils.escapeHtml;
    const h = existing || { name: '', category: 'English Learning Consistency', targetPerWeek: 7, active: true };

    PersonalOS.components.modal.open({
      title: existing ? 'Edit Habit' : 'Add Habit / Routine',
      maxWidth: '460px',
      bodyHtml: `
        <form id="habit-form">
          <div class="form-group"><label class="form-label" for="hb-name">Habit Name</label><input class="form-input" id="hb-name" type="text" required value="${esc(h.name)}" placeholder="e.g., 30 min Daily English Practice" /></div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="hb-cat">Category</label>
              <select class="form-select" id="hb-cat">
                ${['Study Habits', 'English Learning Consistency', 'Reading', 'Sleep Routine', 'Exercise', 'Screen-Time Awareness', 'Personal Reflection', 'Daily Planning']
                  .map((c) => `<option value="${c}" ${h.category === c ? 'selected' : ''}>${c}</option>`).join('')}
              </select>
            </div>
            <div class="form-group"><label class="form-label" for="hb-tgt">Days / Week Target</label><input class="form-input" id="hb-tgt" type="number" min="1" max="7" value="${Number(h.targetPerWeek || 7)}" /></div>
          </div>
        </form>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" id="hb-cancel">Cancel</button>
        <button type="submit" form="habit-form" class="btn btn-primary">${existing ? 'Update' : 'Save Habit'}</button>
      `,
      onMount: (el, close) => {
        el.querySelector('#hb-cancel').addEventListener('click', close);
        el.querySelector('#habit-form').addEventListener('submit', async (e) => {
          e.preventDefault();
          const payload = {
            name: PersonalOS.utils.sanitizeText(el.querySelector('#hb-name').value, 160),
            category: el.querySelector('#hb-cat').value,
            targetPerWeek: Math.max(1, Math.min(7, Number(el.querySelector('#hb-tgt').value || 7))),
            active: true
          };
          if (existing) await PersonalOS.core.db.update('Habits', existing.id, payload);
          else await PersonalOS.core.db.create('Habits', payload);
          PersonalOS.components.toast.show('Habit saved.', 'success');
          close();
        });
      }
    });
  }

  async function render(container) {
    const esc = PersonalOS.utils.escapeHtml;
    const [habits, logs] = await Promise.all([
      PersonalOS.core.db.getAll('Habits'),
      PersonalOS.core.db.getAll('HabitLogs')
    ]);
    const last7 = getLastNDates(7);
    const last30 = getLastNDates(30);
    const logSet = new Set(logs.map((l) => `${l.habitId}:${l.date}`));

    const possible7 = habits.length * 7;
    const done7 = habits.reduce((sum, h) => sum + last7.filter((d) => logSet.has(`${h.id}:${d}`)).length, 0);
    const weeklyPct = possible7 > 0 ? Math.round((done7 / possible7) * 100) : 0;

    const possible30 = habits.length * 30;
    const done30 = habits.reduce((sum, h) => sum + last30.filter((d) => logSet.has(`${h.id}:${d}`)).length, 0);
    const monthlyPct = possible30 > 0 ? Math.round((done30 / possible30) * 100) : 0;

    container.innerHTML = `
      <div class="module-header">
        <div>
          <h1 class="page-title">Habits &amp; Routine Tracker</h1>
          <div class="module-meta">
            <span class="badge badge-neutral">${habits.length} active habits</span>
            <span class="badge badge-success">7-Day Consistency: ${weeklyPct}%</span>
            <span class="badge badge-primary">30-Day Consistency: ${monthlyPct}%</span>
          </div>
        </div>
        <button type="button" class="btn btn-primary" id="btn-new-habit"><i data-lucide="plus"></i><span>New Habit</span></button>
      </div>

      ${
        habits.length === 0
          ? `<div class="card"><div class="empty-state"><div class="empty-state-icon"><i data-lucide="repeat"></i></div><div class="empty-state-title">No habits tracked yet</div><p class="empty-state-desc">Build daily consistency for study, English practice, reading, sleep, exercise, and daily planning.</p></div></div>`
          : `<div class="card"><div class="record-list">
               ${habits.map((h) => `
                 <div class="record-row" style="flex-wrap:wrap;">
                   <div class="record-main">
                     <div class="record-title">${esc(h.name)}</div>
                     <div class="record-sub">${esc(h.category)} • Target ${h.targetPerWeek || 7}d/wk</div>
                   </div>
                   <div class="habit-day-row">
                     ${last7.map((d) => {
                       const done = logSet.has(`${h.id}:${d}`);
                       const label = d.slice(8);
                       return `<button type="button" class="habit-day-btn ${done ? 'done' : ''}" data-hb-toggle="${esc(h.id)}|${d}" title="${d}">${label}</button>`;
                     }).join('')}
                     <button type="button" class="btn-icon" data-hb-del="${esc(h.id)}"><i data-lucide="trash-2"></i></button>
                   </div>
                 </div>
               `).join('')}
             </div></div>`
      }
    `;

    container.querySelector('#btn-new-habit').addEventListener('click', () => openHabitModal(null));
    container.querySelectorAll('[data-hb-toggle]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const [habitId, date] = btn.dataset.hbToggle.split('|');
        const existingLog = logs.find((l) => l.habitId === habitId && l.date === date);
        if (existingLog) await PersonalOS.core.db.softDelete('HabitLogs', existingLog.id);
        else await PersonalOS.core.db.create('HabitLogs', { habitId, date, completed: true });
      });
    });
    container.querySelectorAll('[data-hb-del]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const h = habits.find((x) => x.id === btn.dataset.hbDel);
        if (!h) return;
        PersonalOS.components.modal.confirm({
          title: 'Delete Habit?',
          message: `Remove "${h.name}"?`,
          confirmLabel: 'Delete',
          danger: true,
          onConfirm: async () => PersonalOS.core.db.softDelete('Habits', h.id)
        });
      });
    });
    if (root.lucide) root.lucide.createIcons();
  }

  PersonalOS.modules.habits = { render, openHabitModal };
})(typeof window !== 'undefined' ? window : globalThis);
