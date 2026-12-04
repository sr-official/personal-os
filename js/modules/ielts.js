/* Personal OS — IELTS Preparation Module (Academic & General Training — Milestone 4) */
(function (root) {
  'use strict';

  const PersonalOS = (root.PersonalOS = root.PersonalOS || {});
  PersonalOS.modules = PersonalOS.modules || {};

  /**
   * Standard IELTS overall band rounding (nearest 0.5).
   */
  function calculateOverallBand(l, r, w, s) {
    const nums = [l, r, w, s].map(Number).filter((n) => !Number.isNaN(n) && n > 0);
    if (nums.length === 0) return 0;
    const avg = nums.reduce((a, b) => a + b, 0) / nums.length;
    return Math.round(avg * 2) / 2;
  }

  function openPracticeModal(existing = null) {
    const esc = PersonalOS.utils.escapeHtml;
    const today = PersonalOS.utils.date.getISODateToday();
    const p = existing || {
      testType: 'Academic',
      module: 'Listening',
      title: '',
      scoreOrBand: '',
      assessmentSource: 'Self-Assessed',
      weaknesses: '',
      resourceUrl: '',
      date: today
    };

    PersonalOS.components.modal.open({
      title: existing ? 'Edit IELTS Practice Record' : 'Log IELTS Practice Test',
      maxWidth: '540px',
      bodyHtml: `
        <form id="ielts-practice-form">
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="ip-type">IELTS Track</label>
              <select class="form-select" id="ip-type">
                <option value="Academic" ${p.testType === 'Academic' ? 'selected' : ''}>IELTS Academic</option>
                <option value="General Training" ${p.testType === 'General Training' ? 'selected' : ''}>IELTS General Training</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label" for="ip-mod">Module</label>
              <select class="form-select" id="ip-mod">
                ${PersonalOS.CONFIG.IELTS_MODULES.map((m) => `<option value="${m}" ${p.module === m ? 'selected' : ''}>${m}</option>`).join('')}
              </select>
            </div>
          </div>
          <div class="form-group">
            <label class="form-label" for="ip-title">Practice Title / Book</label>
            <input class="form-input" id="ip-title" type="text" required value="${esc(p.title)}" placeholder="e.g., Cambridge 18 Test 2 — Reading" />
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="ip-score">Band / Raw Score</label>
              <input class="form-input" id="ip-score" type="text" required value="${esc(p.scoreOrBand)}" placeholder="e.g., 7.0 (32/40)" />
            </div>
            <div class="form-group">
              <label class="form-label" for="ip-src">Assessment Source</label>
              <select class="form-select" id="ip-src">
                ${['Self-Assessed', 'Answer Key (Cambridge)', 'Instructor / Tutor', 'Official Practice'].map((s) => `<option value="${s}" ${p.assessmentSource === s ? 'selected' : ''}>${s}</option>`).join('')}
              </select>
            </div>
          </div>
          <div class="form-group">
            <label class="form-label" for="ip-weak">Weaknesses &amp; Error Patterns</label>
            <input class="form-input" id="ip-weak" type="text" value="${esc(p.weaknesses || '')}" placeholder="e.g., True/False/Not Given, Map Labelling" />
          </div>
          <div class="form-group" style="margin-bottom:0;">
            <label class="form-label" for="ip-url">Practice Resource Link (Optional)</label>
            <input class="form-input" id="ip-url" type="url" value="${esc(p.resourceUrl || '')}" placeholder="https://..." />
          </div>
        </form>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" id="ip-cancel">Cancel</button>
        <button type="submit" form="ielts-practice-form" class="btn btn-primary">Save Practice</button>
      `,
      onMount: (el, close) => {
        el.querySelector('#ip-cancel').addEventListener('click', close);
        el.querySelector('#ielts-practice-form').addEventListener('submit', async (e) => {
          e.preventDefault();
          const urlRaw = el.querySelector('#ip-url').value.trim();
          const payload = {
            testType: el.querySelector('#ip-type').value,
            module: el.querySelector('#ip-mod').value,
            title: PersonalOS.utils.sanitizeText(el.querySelector('#ip-title').value, 200),
            scoreOrBand: PersonalOS.utils.sanitizeText(el.querySelector('#ip-score').value, 60),
            assessmentSource: el.querySelector('#ip-src').value,
            weaknesses: PersonalOS.utils.sanitizeText(el.querySelector('#ip-weak').value, 400),
            resourceUrl: PersonalOS.utils.isValidUrl(urlRaw) ? urlRaw : '',
            date: existing ? existing.date : today
          };
          if (existing) await PersonalOS.core.db.update('IELTSPractice', existing.id, payload);
          else await PersonalOS.core.db.create('IELTSPractice', payload);
          PersonalOS.components.toast.show('IELTS practice logged.', 'success');
          close();
        });
      }
    });
  }

  function openMockModal() {
    const today = PersonalOS.utils.date.getISODateToday();
    PersonalOS.components.modal.open({
      title: 'Record Full IELTS Mock Test',
      maxWidth: '520px',
      bodyHtml: `
        <form id="ielts-mock-form">
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="im-title">Mock Test Name</label>
              <input class="form-input" id="im-title" type="text" required placeholder="e.g., Full Mock #01 (Cambridge 17)" />
            </div>
            <div class="form-group">
              <label class="form-label" for="im-type">Track</label>
              <select class="form-select" id="im-type">
                <option value="Academic">Academic</option>
                <option value="General Training">General Training</option>
              </select>
            </div>
          </div>
          <div class="form-row">
            <div class="form-group"><label class="form-label" for="im-l">Listening Band</label><input class="form-input" id="im-l" type="number" step="0.5" min="1" max="9" required value="6.5" /></div>
            <div class="form-group"><label class="form-label" for="im-r">Reading Band</label><input class="form-input" id="im-r" type="number" step="0.5" min="1" max="9" required value="6.5" /></div>
          </div>
          <div class="form-row">
            <div class="form-group"><label class="form-label" for="im-w">Writing Self/Tutor Band</label><input class="form-input" id="im-w" type="number" step="0.5" min="1" max="9" required value="6.0" /></div>
            <div class="form-group"><label class="form-label" for="im-s">Speaking Self/Tutor Band</label><input class="form-input" id="im-s" type="number" step="0.5" min="1" max="9" required value="6.5" /></div>
          </div>
          <div class="form-group" style="margin-bottom:0;">
            <label class="form-label" for="im-src">Assessment Source (Non-Official unless Official Exam)</label>
            <select class="form-select" id="im-src">
              <option value="Self-Assessed Mock">Self-Assessed Mock</option>
              <option value="Coaching / Tutor Evaluated">Coaching / Tutor Evaluated</option>
              <option value="Official IELTS Test Result">Official IELTS Test Result</option>
            </select>
          </div>
        </form>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" id="im-cancel">Cancel</button>
        <button type="submit" form="ielts-mock-form" class="btn btn-primary">Save Mock Test</button>
      `,
      onMount: (el, close) => {
        el.querySelector('#im-cancel').addEventListener('click', close);
        el.querySelector('#ielts-mock-form').addEventListener('submit', async (e) => {
          e.preventDefault();
          const l = Number(el.querySelector('#im-l').value);
          const r = Number(el.querySelector('#im-r').value);
          const w = Number(el.querySelector('#im-w').value);
          const s = Number(el.querySelector('#im-s').value);
          const overall = calculateOverallBand(l, r, w, s);
          await PersonalOS.core.db.create('IELTSMockTests', {
            title: PersonalOS.utils.sanitizeText(el.querySelector('#im-title').value, 200),
            testType: el.querySelector('#im-type').value,
            listening: l,
            reading: r,
            writing: w,
            speaking: s,
            overallBand: overall,
            assessmentSource: el.querySelector('#im-src').value,
            date: today
          });
          PersonalOS.components.toast.show(`Mock test saved (Overall Band ${overall.toFixed(1)}).`, 'success');
          close();
        });
      }
    });
  }

  async function render(container) {
    const esc = PersonalOS.utils.escapeHtml;
    const [practices, mocks] = await Promise.all([
      PersonalOS.core.db.getAll('IELTSPractice'),
      PersonalOS.core.db.getAll('IELTSMockTests')
    ]);

    const targetBand = PersonalOS.utils.storage.get(PersonalOS.CONFIG.STORAGE_KEYS.IELTS_TARGET_BAND, '7.5');
    const examDate = PersonalOS.utils.storage.get(PersonalOS.CONFIG.STORAGE_KEYS.IELTS_EXAM_DATE, '');
    const latestMock = mocks[0] || null;

    container.innerHTML = `
      <div class="module-header">
        <div>
          <h1 class="page-title">IELTS Preparation Centre</h1>
          <div class="module-meta">
            <span class="badge badge-english">Target Band: ${esc(targetBand)}</span>
            ${examDate ? `<span class="badge badge-warning">Exam Target: ${esc(examDate)}</span>` : ''}
            <span class="badge badge-neutral">Assessment source always recorded</span>
          </div>
        </div>
        <div class="hero-actions">
          <button type="button" class="btn btn-secondary" id="ielts-add-practice">+ Log Practice</button>
          <button type="button" class="btn btn-primary" id="ielts-add-mock">+ Record Full Mock</button>
        </div>
      </div>

      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-top"><span>Target Band Score</span><span class="kpi-icon english"><i data-lucide="target"></i></span></div>
          <div class="kpi-number">${esc(targetBand)}</div>
          <div class="kpi-meta">Configurable goal</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-top"><span>Latest Mock Band</span><span class="kpi-icon accent"><i data-lucide="award"></i></span></div>
          <div class="kpi-number">${latestMock ? latestMock.overallBand.toFixed(1) : '—'}</div>
          <div class="kpi-meta">${latestMock ? esc(latestMock.assessmentSource) : 'No mock tests yet'}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-top"><span>Full Mock Tests</span><span class="kpi-icon success"><i data-lucide="file-check"></i></span></div>
          <div class="kpi-number">${mocks.length}</div>
          <div class="kpi-meta">Academic &amp; General</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-top"><span>Module Drills</span><span class="kpi-icon english"><i data-lucide="layers"></i></span></div>
          <div class="kpi-number">${practices.length}</div>
          <div class="kpi-meta">L / R / W1-2 / S1-3</div>
        </div>
      </div>

      <div class="card" style="margin-bottom:20px;">
        <div class="card-header"><h2 class="card-title">IELTS Target &amp; Exam Deadline</h2></div>
        <div class="card-body">
          <form id="ielts-target-form" style="display:flex; gap:12px; flex-wrap:wrap; align-items:flex-end;">
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label" for="it-band">Target Band</label>
              <input class="form-input" id="it-band" type="number" step="0.5" min="4" max="9" value="${esc(targetBand)}" style="width:120px;" />
            </div>
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label" for="it-date">Target Exam Date</label>
              <input class="form-input" id="it-date" type="date" value="${esc(examDate)}" />
            </div>
            <button type="submit" class="btn btn-secondary">Save Target</button>
          </form>
        </div>
      </div>

      <div class="settings-grid">
        <div class="card">
          <div class="card-header"><h2 class="card-title">Full Mock Test History (${mocks.length})</h2></div>
          ${
            mocks.length === 0
              ? `<div class="empty-state"><p class="empty-state-desc">Record Listening, Reading, Writing, and Speaking scores to track overall band progress.</p></div>`
              : `<div class="record-list">
                   ${mocks.map((m) => `
                     <div class="record-row">
                       <div class="record-main">
                         <div class="record-title">${esc(m.title)} <span class="badge badge-neutral">${esc(m.testType)}</span></div>
                         <div class="record-sub">L:${m.listening} • R:${m.reading} • W:${m.writing} • S:${m.speaking} • ${esc(m.assessmentSource)} • ${esc(m.date)}</div>
                       </div>
                       <div style="display:flex; gap:6px; align-items:center;">
                         <span class="ielts-band-pill">${m.overallBand.toFixed(1)}</span>
                         <button type="button" class="btn-icon" data-im-del="${esc(m.id)}"><i data-lucide="trash-2"></i></button>
                       </div>
                     </div>
                   `).join('')}
                 </div>`
          }
        </div>

        <div class="card">
          <div class="card-header"><h2 class="card-title">Practice Drills &amp; Weakness Log (${practices.length})</h2></div>
          ${
            practices.length === 0
              ? `<div class="empty-state"><p class="empty-state-desc">Log individual Listening, Reading, Writing Task 1/2, or Speaking Part 1–3 drills.</p></div>`
              : `<div class="record-list">
                   ${practices.map((p) => `
                     <div class="record-row">
                       <div class="record-main">
                         <div class="record-title">${esc(p.title)} <span class="badge badge-english">${esc(p.module)}</span></div>
                         <div class="record-sub">Score: ${esc(p.scoreOrBand)} (${esc(p.assessmentSource)})${p.weaknesses ? ` • Weakness: ${esc(p.weaknesses)}` : ''}</div>
                       </div>
                       <button type="button" class="btn-icon" data-ip-del="${esc(p.id)}"><i data-lucide="trash-2"></i></button>
                     </div>
                   `).join('')}
                 </div>`
          }
        </div>
      </div>
    `;

    container.querySelector('#ielts-add-practice').addEventListener('click', () => openPracticeModal(null));
    container.querySelector('#ielts-add-mock').addEventListener('click', openMockModal);
    container.querySelector('#ielts-target-form').addEventListener('submit', (e) => {
      e.preventDefault();
      PersonalOS.utils.storage.set(PersonalOS.CONFIG.STORAGE_KEYS.IELTS_TARGET_BAND, container.querySelector('#it-band').value);
      PersonalOS.utils.storage.set(PersonalOS.CONFIG.STORAGE_KEYS.IELTS_EXAM_DATE, container.querySelector('#it-date').value);
      PersonalOS.components.toast.show('IELTS target updated.', 'success');
      render(container);
    });
    container.querySelectorAll('[data-im-del]').forEach((b) => {
      b.addEventListener('click', async () => PersonalOS.core.db.softDelete('IELTSMockTests', b.dataset.imDel));
    });
    container.querySelectorAll('[data-ip-del]').forEach((b) => {
      b.addEventListener('click', async () => PersonalOS.core.db.softDelete('IELTSPractice', b.dataset.ipDel));
    });

    if (root.lucide) root.lucide.createIcons();
  }

  PersonalOS.modules.ielts = { render, calculateOverallBand };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = PersonalOS.modules.ielts;
  }
})(typeof window !== 'undefined' ? window : globalThis);
