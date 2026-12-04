/* Personal OS — English Language Development Centre (Core Module — Milestone 4) */
(function (root) {
  'use strict';

  const PersonalOS = (root.PersonalOS = root.PersonalOS || {});
  PersonalOS.modules = PersonalOS.modules || {};

  const DEFAULT_ROADMAP = [
    {
      level: 'LEVEL 1: FOUNDATION',
      topics: [
        'English sentence structure', 'Parts of speech', 'Tenses', 'Articles',
        'Prepositions', 'Subject-verb agreement', 'Basic vocabulary',
        'Simple sentence construction', 'Everyday communication'
      ]
    },
    {
      level: 'LEVEL 2: INTERMEDIATE DEVELOPMENT',
      topics: [
        'Complex sentence structures', 'Conditionals', 'Active and passive voice',
        'Direct and indirect speech', 'Phrasal verbs', 'Collocations',
        'Paragraph writing', 'Listening comprehension', 'Everyday conversation',
        'Pronunciation fundamentals'
      ]
    },
    {
      level: 'LEVEL 3: ADVANCED DEVELOPMENT',
      topics: [
        'Advanced grammar', 'Academic vocabulary', 'Professional communication',
        'Critical reading', 'Argumentative writing', 'Presentation skills',
        'Advanced listening', 'Fluency development', 'Idiomatic expressions',
        'Formal and informal communication'
      ]
    },
    {
      level: 'LEVEL 4: ACADEMIC AND PROFESSIONAL PROFICIENCY',
      topics: [
        'Academic writing', 'Research communication', 'Business correspondence',
        'Professional presentations', 'Interview communication', 'Discussion and debate',
        'Advanced reading comprehension', 'Formal reports', 'Public speaking'
      ]
    }
  ];

  const DEFAULT_PLANNER = {
    Vocabulary: 15,
    Grammar: 15,
    Listening: 15,
    Reading: 15,
    Speaking: 20,
    Writing: 20
  };

  const state = {
    tab: 'overview' // overview | roadmap | planner | review | vocabulary | grammar | speaking | listening | reading | writing | pronunciation
  };

  function getRoadmap() {
    const raw = PersonalOS.utils.storage.get(PersonalOS.CONFIG.STORAGE_KEYS.ENGLISH_ROADMAP, null);
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      } catch (_) {}
    }
    return DEFAULT_ROADMAP.map((lvl, lIdx) => ({
      id: `lvl-${lIdx + 1}`,
      level: lvl.level,
      items: lvl.topics.map((title, tIdx) => ({
        id: `t-${lIdx + 1}-${tIdx + 1}`,
        title,
        done: false
      }))
    }));
  }

  function saveRoadmap(roadmap) {
    PersonalOS.utils.storage.set(PersonalOS.CONFIG.STORAGE_KEYS.ENGLISH_ROADMAP, JSON.stringify(roadmap));
  }

  function getPlanner() {
    const raw = PersonalOS.utils.storage.get(PersonalOS.CONFIG.STORAGE_KEYS.ENGLISH_PLANNER, null);
    if (raw) {
      try {
        return Object.assign({}, DEFAULT_PLANNER, JSON.parse(raw));
      } catch (_) {}
    }
    return Object.assign({}, DEFAULT_PLANNER);
  }

  /**
   * Generate today's English practice tasks in Tasks & Calendar without duplicates.
   */
  async function generateDailySchedule(plannerObj, dateIso) {
    const today = dateIso || PersonalOS.utils.date.getISODateToday();
    const [existingTasks, existingEvents] = await Promise.all([
      PersonalOS.core.db.getAll('Tasks'),
      PersonalOS.core.db.getAll('Events')
    ]);

    let createdTasks = 0;
    let createdEvents = 0;

    for (const [skill, mins] of Object.entries(plannerObj)) {
      const duration = Number(mins || 0);
      if (duration <= 0) continue;
      const plannerKey = `english-daily:${today}:${skill.toLowerCase()}`;
      const title = `English ${skill} Practice (${duration} min)`;

      const taskExists = existingTasks.some((t) => t.plannerKey === plannerKey);
      if (!taskExists) {
        await PersonalOS.core.db.create('Tasks', {
          title,
          category: 'English & IELTS',
          priority: 'Medium',
          status: 'Not Started',
          startDate: today,
          dueDate: today,
          recurrence: 'None',
          plannerKey,
          tags: ['english-planner', skill.toLowerCase()],
          subtasks: [],
          notes: `Generated from Daily English Practice Planner (${duration} min).`
        });
        createdTasks++;
      }

      const eventExists = existingEvents.some((ev) => ev.plannerKey === plannerKey);
      if (!eventExists) {
        await PersonalOS.core.db.create('Events', {
          title,
          eventType: 'English Practice',
          category: 'English & IELTS',
          startDate: today,
          startTime: '20:00',
          endTime: '20:30',
          recurrence: 'None',
          plannerKey,
          notes: `Scheduled ${duration} min ${skill} session.`
        });
        createdEvents++;
      }
    }

    return { createdTasks, createdEvents };
  }

  async function renderOverview(el) {
    const esc = PersonalOS.utils.escapeHtml;
    const [vocab, grammar, speaking, listening, reading, writing, pron, ieltsP, ieltsM, assessments] = await Promise.all([
      PersonalOS.core.db.getAll('EnglishVocabulary'),
      PersonalOS.core.db.getAll('EnglishGrammar'),
      PersonalOS.core.db.getAll('EnglishSpeaking'),
      PersonalOS.core.db.getAll('EnglishListening'),
      PersonalOS.core.db.getAll('EnglishReading'),
      PersonalOS.core.db.getAll('EnglishWriting'),
      PersonalOS.core.db.getAll('EnglishPronunciation'),
      PersonalOS.core.db.getAll('IELTSPractice'),
      PersonalOS.core.db.getAll('IELTSMockTests'),
      PersonalOS.core.db.getAll('EnglishAssessments')
    ]);

    const totalMins =
      speaking.reduce((s, x) => s + Number(x.durationMinutes || 0), 0) +
      listening.reduce((s, x) => s + Number(x.durationMinutes || 0), 0) +
      reading.reduce((s, x) => s + Number(x.durationMinutes || 0), 0);
    const totalHours = (totalMins / 60).toFixed(1);

    const selfLevel = PersonalOS.utils.storage.get(PersonalOS.CONFIG.STORAGE_KEYS.ENGLISH_LEVEL, 'Not Set (Self-Assessed)');
    const targetLevel = PersonalOS.utils.storage.get(PersonalOS.CONFIG.STORAGE_KEYS.ENGLISH_TARGET, 'C1 / IELTS 8.5+');

    el.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-top"><span>Self-Assessed Level</span><span class="kpi-icon english"><i data-lucide="user-check"></i></span></div>
          <div class="kpi-number" style="font-size:1.15rem;">${esc(selfLevel)}</div>
          <div class="kpi-meta">Target: ${esc(targetLevel)}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-top"><span>Logged Study Hours</span><span class="kpi-icon accent"><i data-lucide="clock"></i></span></div>
          <div class="kpi-number">${totalHours}h</div>
          <div class="kpi-meta">${totalMins} total practice mins</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-top"><span>Vocabulary &amp; Grammar</span><span class="kpi-icon success"><i data-lucide="book-open"></i></span></div>
          <div class="kpi-number">${vocab.length} / ${grammar.filter((g) => g.status === 'Completed').length}</div>
          <div class="kpi-meta">${vocab.filter((v) => v.learningStatus === 'Mastered').length} mastered words</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-top"><span>4-Skills &amp; IELTS Logs</span><span class="kpi-icon english"><i data-lucide="award"></i></span></div>
          <div class="kpi-number">${speaking.length + listening.length + reading.length + writing.length}</div>
          <div class="kpi-meta">${ieltsP.length + ieltsM.length} IELTS • ${pron.length} pronunciation</div>
        </div>
      </div>

      <div class="settings-grid">
        <div class="card">
          <div class="card-header"><h2 class="card-title">Proficiency Profile (Self-Assessed Only)</h2></div>
          <div class="card-body">
            <form id="eng-profile-form">
              <div class="form-row">
                <div class="form-group">
                  <label class="form-label" for="eng-self-lvl">Current Self-Assessed Level</label>
                  <select class="form-select" id="eng-self-lvl">
                    ${['Not Set (Self-Assessed)', 'A1 Foundation', 'A2 Elementary', 'B1 Intermediate', 'B2 Upper-Intermediate', 'C1 Advanced', 'C2 Proficient']
                      .map((l) => `<option value="${l}" ${selfLevel === l ? 'selected' : ''}>${l}</option>`).join('')}
                  </select>
                </div>
                <div class="form-group">
                  <label class="form-label" for="eng-target-lvl">Target Proficiency</label>
                  <input class="form-input" id="eng-target-lvl" type="text" value="${esc(targetLevel)}" />
                </div>
              </div>
              <button type="submit" class="btn btn-primary">Save Level Profile</button>
            </form>
            <p class="text-xs text-muted" style="margin-top:8px;">Personal OS never assigns an automatic CEFR level. Formal assessments are logged separately below.</p>
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <h2 class="card-title">Recorded Assessments (${assessments.length})</h2>
            <button type="button" class="btn btn-secondary" id="eng-add-assess">+ Log Assessment</button>
          </div>
          ${
            assessments.length === 0
              ? `<div class="empty-state"><p class="empty-state-desc">Record external placement tests, mock scores, or mentor evaluations separately from your self-assessment.</p></div>`
              : `<div class="record-list">
                   ${assessments.slice(0, 5).map((a) => `
                     <div class="record-row">
                       <div class="record-main">
                         <div class="record-title">${esc(a.assessmentType)} — ${esc(a.result)}</div>
                         <div class="record-sub">${esc(a.source || 'External')} • ${esc(a.date)}</div>
                       </div>
                     </div>
                   `).join('')}
                 </div>`
          }
        </div>
      </div>
    `;

    el.querySelector('#eng-profile-form').addEventListener('submit', (e) => {
      e.preventDefault();
      PersonalOS.utils.storage.set(PersonalOS.CONFIG.STORAGE_KEYS.ENGLISH_LEVEL, el.querySelector('#eng-self-lvl').value);
      PersonalOS.utils.storage.set(PersonalOS.CONFIG.STORAGE_KEYS.ENGLISH_TARGET, PersonalOS.utils.sanitizeText(el.querySelector('#eng-target-lvl').value, 80));
      PersonalOS.components.toast.show('English proficiency profile updated.', 'success');
      renderOverview(el);
    });

    el.querySelector('#eng-add-assess').addEventListener('click', () => {
      const today = PersonalOS.utils.date.getISODateToday();
      PersonalOS.components.modal.open({
        title: 'Log English Assessment Result',
        maxWidth: '460px',
        bodyHtml: `
          <form id="eng-assess-form">
            <div class="form-group">
              <label class="form-label" for="ea-type">Assessment Name</label>
              <input class="form-input" id="ea-type" type="text" required placeholder="e.g., British Council Placement Test" />
            </div>
            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="ea-res">Score / Result</label>
                <input class="form-input" id="ea-res" type="text" required placeholder="e.g., B2 / 78%" />
              </div>
              <div class="form-group">
                <label class="form-label" for="ea-src">Source</label>
                <input class="form-input" id="ea-src" type="text" placeholder="Official / Tutor / Mock" />
              </div>
            </div>
          </form>
        `,
        footerHtml: `
          <button type="button" class="btn btn-secondary" id="ea-cancel">Cancel</button>
          <button type="submit" form="eng-assess-form" class="btn btn-primary">Save Result</button>
        `,
        onMount: (m, close) => {
          m.querySelector('#ea-cancel').addEventListener('click', close);
          m.querySelector('#eng-assess-form').addEventListener('submit', async (ev) => {
            ev.preventDefault();
            await PersonalOS.core.db.create('EnglishAssessments', {
              assessmentType: PersonalOS.utils.sanitizeText(m.querySelector('#ea-type').value, 140),
              result: PersonalOS.utils.sanitizeText(m.querySelector('#ea-res').value, 80),
              source: PersonalOS.utils.sanitizeText(m.querySelector('#ea-src').value, 100),
              date: today
            });
            PersonalOS.components.toast.show('Assessment logged.', 'success');
            close();
          });
        }
      });
    });
  }

  function renderRoadmap(el) {
    const esc = PersonalOS.utils.escapeHtml;
    const roadmap = getRoadmap();
    const totalTopics = roadmap.reduce((s, l) => s + l.items.length, 0);
    const doneTopics = roadmap.reduce((s, l) => s + l.items.filter((i) => i.done).length, 0);
    const pct = totalTopics > 0 ? Math.round((doneTopics / totalTopics) * 100) : 0;

    el.innerHTML = `
      <div class="milestone-banner">
        <div>
          <div style="font-weight:600;">4-Level Editable English Roadmap (${doneTopics}/${totalTopics} Completed — ${pct}%)</div>
          <p class="text-xs text-muted">Check off completed topics or add your own custom learning items to any level.</p>
        </div>
        <span class="badge badge-english">${pct}% Complete</span>
      </div>

      <div class="roadmap-grid">
        ${roadmap
          .map((lvl, lIdx) => {
            const lvlDone = lvl.items.filter((i) => i.done).length;
            return `
              <div class="card">
                <div class="card-header">
                  <h3 class="card-title">${esc(lvl.level)}</h3>
                  <span class="badge badge-neutral">${lvlDone}/${lvl.items.length}</span>
                </div>
                <div class="card-body">
                  <div class="subtask-list">
                    ${lvl.items
                      .map(
                        (item, tIdx) => `
                        <label class="subtask-item ${item.done ? 'done' : ''}" style="cursor:pointer;">
                          <input type="checkbox" data-rm-toggle="${lIdx}:${tIdx}" ${item.done ? 'checked' : ''} />
                          <span style="flex:1;">${esc(item.title)}</span>
                          <button type="button" class="btn-ghost text-xs" data-rm-del="${lIdx}:${tIdx}" aria-label="Remove topic">&times;</button>
                        </label>
                      `
                      )
                      .join('')}
                  </div>
                  <div style="display:flex; gap:6px; margin-top:10px;">
                    <input class="form-input" data-rm-input="${lIdx}" type="text" placeholder="Add custom topic..." />
                    <button type="button" class="btn btn-secondary" data-rm-add="${lIdx}">Add</button>
                  </div>
                </div>
              </div>
            `;
          })
          .join('')}
      </div>
    `;

    el.querySelectorAll('[data-rm-toggle]').forEach((cb) => {
      cb.addEventListener('change', () => {
        const [li, ti] = cb.dataset.rmToggle.split(':').map(Number);
        roadmap[li].items[ti].done = cb.checked;
        saveRoadmap(roadmap);
        renderRoadmap(el);
      });
    });
    el.querySelectorAll('[data-rm-del]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        const [li, ti] = btn.dataset.rmDel.split(':').map(Number);
        roadmap[li].items.splice(ti, 1);
        saveRoadmap(roadmap);
        renderRoadmap(el);
      });
    });
    el.querySelectorAll('[data-rm-add]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const li = Number(btn.dataset.rmAdd);
        const input = el.querySelector(`[data-rm-input="${li}"]`);
        const title = PersonalOS.utils.sanitizeText(input.value, 160);
        if (!title) return;
        roadmap[li].items.push({ id: PersonalOS.utils.uuid(), title, done: false });
        saveRoadmap(roadmap);
        renderRoadmap(el);
      });
    });
  }

  function renderPlanner(el) {
    const planner = getPlanner();
    const totalMins = Object.values(planner).reduce((s, v) => s + Number(v || 0), 0);

    el.innerHTML = `
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Configurable Daily English Practice Planner (${totalMins} min/day)</h2>
            <p class="text-xs text-muted">Suggested routine (non-compulsory). Generates tasks &amp; calendar blocks for today without creating duplicates.</p>
          </div>
          <button type="button" class="btn btn-primary" id="btn-gen-daily-eng">Generate Today's Tasks &amp; Calendar</button>
        </div>
        <div class="card-body">
          <form id="eng-planner-form">
            <div class="form-row">
              ${Object.entries(planner)
                .map(
                  ([skill, mins]) => `
                  <div class="form-group">
                    <label class="form-label" for="pl-${skill}">${skill} (minutes/day)</label>
                    <input class="form-input" id="pl-${skill}" data-pl-skill="${skill}" type="number" min="0" max="180" value="${Number(mins)}" />
                  </div>
                `
                )
                .join('')}
            </div>
            <button type="submit" class="btn btn-secondary">Save Daily Targets</button>
          </form>
        </div>
      </div>
    `;

    el.querySelector('#eng-planner-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const updated = {};
      el.querySelectorAll('[data-pl-skill]').forEach((inp) => {
        updated[inp.dataset.plSkill] = Math.max(0, Number(inp.value || 0));
      });
      PersonalOS.utils.storage.set(PersonalOS.CONFIG.STORAGE_KEYS.ENGLISH_PLANNER, JSON.stringify(updated));
      PersonalOS.components.toast.show('Daily English targets saved.', 'success');
      renderPlanner(el);
    });

    el.querySelector('#btn-gen-daily-eng').addEventListener('click', async () => {
      const current = getPlanner();
      const res = await generateDailySchedule(current);
      if (res.createdTasks === 0 && res.createdEvents === 0) {
        PersonalOS.components.toast.show("Today's English schedule is already generated (no duplicates created).", 'info');
      } else {
        PersonalOS.components.toast.show(`Generated ${res.createdTasks} task(s) and ${res.createdEvents} calendar block(s) for today.`, 'success');
      }
    });
  }

  async function renderWeeklyReview(el) {
    const [vocab, grammar, speaking, listening, reading, writing] = await Promise.all([
      PersonalOS.core.db.getAll('EnglishVocabulary'),
      PersonalOS.core.db.getAll('EnglishGrammar'),
      PersonalOS.core.db.getAll('EnglishSpeaking'),
      PersonalOS.core.db.getAll('EnglishListening'),
      PersonalOS.core.db.getAll('EnglishReading'),
      PersonalOS.core.db.getAll('EnglishWriting')
    ]);

    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - 7);
    const cutoffIso = cutoff.toISOString().slice(0, 10);
    const inWeek = (d) => d && String(d).slice(0, 10) >= cutoffIso;

    const wkSpeak = speaking.filter((x) => inWeek(x.date));
    const wkListen = listening.filter((x) => inWeek(x.date));
    const wkRead = reading.filter((x) => inWeek(x.date));
    const wkWrite = writing.filter((x) => inWeek(x.date));
    const wkVocab = vocab.filter((x) => inWeek(x.dateLearned));
    const wkGrammar = grammar.filter((x) => x.status === 'Completed' && inWeek(x.revisionDate));

    const speakMins = wkSpeak.reduce((s, x) => s + Number(x.durationMinutes || 0), 0);
    const listenMins = wkListen.reduce((s, x) => s + Number(x.durationMinutes || 0), 0);
    const readMins = wkRead.reduce((s, x) => s + Number(x.durationMinutes || 0), 0);
    const totalHours = ((speakMins + listenMins + readMins) / 60).toFixed(1);

    const totalReviews = vocab.reduce((s, v) => s + Number(v.reviewCount || 0), 0);
    const correctReviews = vocab.reduce((s, v) => s + Number(v.correctCount || 0), 0);
    const accuracy = totalReviews > 0 ? `${Math.round((correctReviews / totalReviews) * 100)}%` : 'N/A';

    const activeDays = new Set([
      ...wkSpeak.map((x) => x.date),
      ...wkListen.map((x) => x.date),
      ...wkRead.map((x) => x.date),
      ...wkWrite.map((x) => x.date),
      ...wkVocab.map((x) => x.dateLearned)
    ].filter(Boolean));

    el.innerHTML = `
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Weekly English Development Report (Last 7 Days)</h2>
            <p class="text-xs text-muted">Computed strictly from stored IndexedDB records since ${cutoffIso}</p>
          </div>
          <span class="badge badge-english">${activeDays.size}/7 Active Days</span>
        </div>
        <div class="card-body">
          <div class="mini-stats-grid" style="grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));">
            <div class="mini-stat"><div class="mini-stat-label">Total Study Hours</div><div class="mini-stat-value">${totalHours}h</div></div>
            <div class="mini-stat"><div class="mini-stat-label">Completed Sessions</div><div class="mini-stat-value">${wkSpeak.length + wkListen.length + wkRead.length + wkWrite.length}</div></div>
            <div class="mini-stat"><div class="mini-stat-label">New Vocabulary</div><div class="mini-stat-value">${wkVocab.length}</div></div>
            <div class="mini-stat"><div class="mini-stat-label">Vocab Revision Accuracy</div><div class="mini-stat-value">${accuracy}</div></div>
            <div class="mini-stat"><div class="mini-stat-label">Grammar Completed</div><div class="mini-stat-value">${wkGrammar.length}</div></div>
            <div class="mini-stat"><div class="mini-stat-label">Speaking Duration</div><div class="mini-stat-value">${speakMins}m</div></div>
            <div class="mini-stat"><div class="mini-stat-label">Listening Duration</div><div class="mini-stat-value">${listenMins}m</div></div>
            <div class="mini-stat"><div class="mini-stat-label">Writing Submissions</div><div class="mini-stat-value">${wkWrite.length}</div></div>
          </div>
        </div>
      </div>
    `;
  }

  async function render(container) {
    const tabs = [
      { id: 'overview', label: 'Overview' },
      { id: 'roadmap', label: '4-Level Roadmap' },
      { id: 'vocabulary', label: 'Vocabulary & SRS' },
      { id: 'grammar', label: 'Grammar' },
      { id: 'speaking', label: 'Speaking' },
      { id: 'listening', label: 'Listening' },
      { id: 'reading', label: 'Reading' },
      { id: 'writing', label: 'Writing' },
      { id: 'pronunciation', label: 'Pronunciation' },
      { id: 'planner', label: 'Daily Planner' },
      { id: 'review', label: 'Weekly Review' }
    ];

    container.innerHTML = `
      <div class="module-header">
        <div>
          <h1 class="page-title">English Language Development Centre</h1>
          <div class="module-meta">
            <span class="badge badge-english">Core Dedicated LMS</span>
            <span class="badge badge-neutral">4-Level Roadmap • SRS • 4 Skills</span>
          </div>
        </div>
        <button type="button" class="btn btn-secondary" id="eng-jump-ielts">
          <i data-lucide="award"></i><span>IELTS Prep</span>
        </button>
      </div>

      <div class="english-subnav" role="tablist">
        ${tabs.map((t) => `<button type="button" class="english-tab-btn ${state.tab === t.id ? 'active' : ''}" data-eng-tab="${t.id}">${t.label}</button>`).join('')}
      </div>

      <div id="english-tab-content"></div>
    `;

    container.querySelector('#eng-jump-ielts').addEventListener('click', () => PersonalOS.router.navigate('ielts'));
    container.querySelectorAll('[data-eng-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.tab = btn.dataset.engTab;
        render(container);
      });
    });

    const content = container.querySelector('#english-tab-content');
    if (state.tab === 'overview') await renderOverview(content);
    else if (state.tab === 'roadmap') renderRoadmap(content);
    else if (state.tab === 'planner') renderPlanner(content);
    else if (state.tab === 'review') await renderWeeklyReview(content);
    else if (state.tab === 'vocabulary') await PersonalOS.modules.vocabulary.render(content);
    else if (state.tab === 'grammar') await PersonalOS.modules.grammar.render(content);
    else if (state.tab === 'speaking') await PersonalOS.modules.speaking.render(content);
    else if (state.tab === 'listening') await PersonalOS.modules.listening.render(content);
    else if (state.tab === 'reading') await PersonalOS.modules.reading.render(content);
    else if (state.tab === 'writing') await PersonalOS.modules.writing.render(content);
    else if (state.tab === 'pronunciation') await PersonalOS.modules.pronunciation.render(content);

    if (root.lucide) root.lucide.createIcons();
  }

  PersonalOS.modules.englishLearning = {
    render,
    generateDailySchedule,
    DEFAULT_ROADMAP,
    DEFAULT_PLANNER
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = PersonalOS.modules.englishLearning;
  }
})(typeof window !== 'undefined' ? window : globalThis);
