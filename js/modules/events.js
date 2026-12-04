/* Personal OS — Organizational Event Management Module (Milestone 4) */
(function (root) {
  'use strict';

  const PersonalOS = (root.PersonalOS = root.PersonalOS || {});
  PersonalOS.modules = PersonalOS.modules || {};

  function openOrgEventModal(existing = null) {
    const esc = PersonalOS.utils.escapeHtml;
    const today = PersonalOS.utils.date.getISODateToday();
    const ev = existing || {
      title: '',
      category: 'PCIU Business Club (PBC)',
      eventType: 'Event',
      startDate: today,
      venue: '',
      orgBudgetBdt: 0,
      sponsorshipBdt: 0,
      registrations: 0,
      speakersJudges: '',
      volunteersTeam: '',
      postEventReport: '',
      isOrgEvent: true
    };

    PersonalOS.components.modal.open({
      title: existing ? 'Edit Organizational Event' : 'Create Organizational Event',
      maxWidth: '620px',
      bodyHtml: `
        <form id="org-event-form">
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="oe-title">Event Name</label>
              <input class="form-input" id="oe-title" type="text" required value="${esc(ev.title)}" placeholder="e.g., Business Paradox 2027" />
            </div>
            <div class="form-group">
              <label class="form-label" for="oe-cat">Organization / Category</label>
              <select class="form-select" id="oe-cat">
                ${PersonalOS.CONFIG.CATEGORIES.map((c) => `<option value="${esc(c)}" ${ev.category === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}
              </select>
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="oe-date">Event Date</label>
              <input class="form-input" id="oe-date" type="date" required value="${esc(ev.startDate || today)}" />
            </div>
            <div class="form-group">
              <label class="form-label" for="oe-venue">Venue</label>
              <input class="form-input" id="oe-venue" type="text" value="${esc(ev.venue || '')}" placeholder="PCIU Auditorium, Chattogram" />
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="oe-budget">Org Budget (BDT — separate from Personal Finance)</label>
              <input class="form-input" id="oe-budget" type="number" min="0" value="${Number(ev.orgBudgetBdt || 0)}" />
            </div>
            <div class="form-group">
              <label class="form-label" for="oe-spon">Sponsorship Secured (BDT)</label>
              <input class="form-input" id="oe-spon" type="number" min="0" value="${Number(ev.sponsorshipBdt || 0)}" />
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="oe-reg">Registrations Count</label>
              <input class="form-input" id="oe-reg" type="number" min="0" value="${Number(ev.registrations || 0)}" />
            </div>
            <div class="form-group">
              <label class="form-label" for="oe-spk">Speakers / Judges / Guests</label>
              <input class="form-input" id="oe-spk" type="text" value="${esc(ev.speakersJudges || '')}" placeholder="Names &amp; roles..." />
            </div>
          </div>
          <div class="form-group">
            <label class="form-label" for="oe-team">Volunteers &amp; Team Responsibilities</label>
            <textarea class="form-textarea" id="oe-team" placeholder="Logistics, media, hospitality, registration leads...">${esc(ev.volunteersTeam || '')}</textarea>
          </div>
          <div class="form-group" style="margin-bottom:0;">
            <label class="form-label" for="oe-report">Timeline &amp; Post-Event Report Notes</label>
            <textarea class="form-textarea" id="oe-report" placeholder="Run-of-show timeline and post-event evaluation...">${esc(ev.postEventReport || '')}</textarea>
          </div>
        </form>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" id="oe-cancel">Cancel</button>
        <button type="submit" form="org-event-form" class="btn btn-primary">${existing ? 'Update Event' : 'Create Event'}</button>
      `,
      onMount: (el, close) => {
        el.querySelector('#oe-cancel').addEventListener('click', close);
        el.querySelector('#org-event-form').addEventListener('submit', async (e) => {
          e.preventDefault();
          const payload = {
            title: PersonalOS.utils.sanitizeText(el.querySelector('#oe-title').value, 200),
            category: el.querySelector('#oe-cat').value,
            eventType: 'Event',
            isOrgEvent: true,
            startDate: el.querySelector('#oe-date').value,
            venue: PersonalOS.utils.sanitizeText(el.querySelector('#oe-venue').value, 160),
            orgBudgetBdt: Math.max(0, Number(el.querySelector('#oe-budget').value || 0)),
            sponsorshipBdt: Math.max(0, Number(el.querySelector('#oe-spon').value || 0)),
            registrations: Math.max(0, Number(el.querySelector('#oe-reg').value || 0)),
            speakersJudges: PersonalOS.utils.sanitizeText(el.querySelector('#oe-spk').value, 400),
            volunteersTeam: PersonalOS.utils.sanitizeText(el.querySelector('#oe-team').value, 1000),
            postEventReport: PersonalOS.utils.sanitizeText(el.querySelector('#oe-report').value, 1500)
          };
          if (existing) await PersonalOS.core.db.update('Events', existing.id, payload);
          else await PersonalOS.core.db.create('Events', payload);
          PersonalOS.components.toast.show('Organizational event saved.', 'success');
          close();
        });
      }
    });
  }

  async function render(container) {
    const esc = PersonalOS.utils.escapeHtml;
    const allEvents = await PersonalOS.core.db.getAll('Events');
    const orgEvents = allEvents.filter((e) => e.isOrgEvent || e.eventType === 'Event');

    container.innerHTML = `
      <div class="module-header">
        <div>
          <h1 class="page-title">Event Management</h1>
          <div class="module-meta">
            <span class="badge badge-neutral">${orgEvents.length} events</span>
            <span class="badge badge-warning">Organizational budgets isolated from Personal Finance</span>
          </div>
        </div>
        <button type="button" class="btn btn-primary" id="btn-new-org-event"><i data-lucide="plus"></i><span>New Event</span></button>
      </div>

      ${
        orgEvents.length === 0
          ? `<div class="card"><div class="empty-state"><div class="empty-state-icon"><i data-lucide="calendar-range"></i></div><div class="empty-state-title">No organizational events created yet</div><p class="empty-state-desc">Manage club competitions, seminars, budgets, sponsorships, speakers, judges, volunteers, and registrations.</p></div></div>`
          : `<div class="projects-grid">
               ${orgEvents.map((ev) => `
                 <div class="project-card">
                   <div class="project-card-top">
                     <div>
                       <div style="font-weight:600;">${esc(ev.title)}</div>
                       <div class="text-xs text-muted">${esc(ev.category)} • ${esc(PersonalOS.utils.date.formatShortDate(ev.startDate))}${ev.venue ? ` • ${esc(ev.venue)}` : ''}</div>
                     </div>
                     <div style="display:flex; gap:4px;">
                       <button type="button" class="btn-icon" data-oe-edit="${esc(ev.id)}"><i data-lucide="pencil"></i></button>
                       <button type="button" class="btn-icon" data-oe-del="${esc(ev.id)}"><i data-lucide="trash-2"></i></button>
                     </div>
                   </div>
                   <div class="mini-stats-grid">
                     <div class="mini-stat"><div class="mini-stat-label">Org Budget</div><div class="mini-stat-value" style="font-size:0.9375rem;">৳${Number(ev.orgBudgetBdt || 0).toLocaleString()}</div></div>
                     <div class="mini-stat"><div class="mini-stat-label">Sponsorship</div><div class="mini-stat-value" style="font-size:0.9375rem;">৳${Number(ev.sponsorshipBdt || 0).toLocaleString()}</div></div>
                   </div>
                   <div class="text-xs text-secondary">Registrations: <strong>${Number(ev.registrations || 0)}</strong>${ev.speakersJudges ? ` • Guests: ${esc(ev.speakersJudges)}` : ''}</div>
                 </div>
               `).join('')}
             </div>`
      }
    `;

    container.querySelector('#btn-new-org-event').addEventListener('click', () => openOrgEventModal(null));
    container.querySelectorAll('[data-oe-edit]').forEach((b) => {
      b.addEventListener('click', () => {
        const ev = orgEvents.find((x) => x.id === b.dataset.oeEdit);
        if (ev) openOrgEventModal(ev);
      });
    });
    container.querySelectorAll('[data-oe-del]').forEach((b) => {
      b.addEventListener('click', () => {
        const ev = orgEvents.find((x) => x.id === b.dataset.oeDel);
        if (!ev) return;
        PersonalOS.components.modal.confirm({
          title: 'Delete Event?',
          message: `Remove "${ev.title}"?`,
          confirmLabel: 'Delete',
          danger: true,
          onConfirm: async () => PersonalOS.core.db.softDelete('Events', ev.id)
        });
      });
    });
    if (root.lucide) root.lucide.createIcons();
  }

  PersonalOS.modules.events = { render, openOrgEventModal };
})(typeof window !== 'undefined' ? window : globalThis);
