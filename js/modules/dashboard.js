/* Personal OS — Main Dashboard Module (100% Real IndexedDB Data — Milestone 3 Enhanced) */
(function (root) {
  'use strict';

  const PersonalOS = (root.PersonalOS = root.PersonalOS || {});
  PersonalOS.modules = PersonalOS.modules || {};

  let activityChartInstance = null;

  function destroyCharts() {
    if (activityChartInstance) {
      activityChartInstance.destroy();
      activityChartInstance = null;
    }
  }

  function priorityBadgeClass(priority) {
    if (priority === 'Critical') return 'badge-danger';
    if (priority === 'High') return 'badge-warning';
    if (priority === 'Medium') return 'badge-primary';
    return 'badge-neutral';
  }

  function renderActivityChart(canvas, counts) {
    destroyCharts();
    if (!canvas || typeof root.Chart === 'undefined') return;

    const styles = getComputedStyle(document.documentElement);
    const gridColor = styles.getPropertyValue('--chart-grid').trim() || 'rgba(148,163,184,0.18)';
    const tickColor = styles.getPropertyValue('--chart-tick').trim() || '#64748B';
    const accent = styles.getPropertyValue('--accent-primary').trim() || '#2563EB';
    const englishColor = styles.getPropertyValue('--status-english').trim() || '#7C3AED';
    const successColor = styles.getPropertyValue('--status-success').trim() || '#059669';

    activityChartInstance = new root.Chart(canvas.getContext('2d'), {
      type: 'bar',
      data: {
        labels: ['Pending Tasks', 'Completed', 'Projects', 'Goals', 'Ideas', 'Notes', 'English Vocab'],
        datasets: [
          {
            label: 'Stored Records',
            data: [
              counts.pendingTasks,
              counts.completedTasks,
              counts.projects,
              counts.goals,
              counts.ideas,
              counts.notes,
              counts.vocab
            ],
            backgroundColor: [
              accent,
              successColor,
              accent,
              successColor,
              '#D97706',
              '#64748B',
              englishColor
            ],
            borderRadius: 6,
            maxBarThickness: 34
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            padding: 10,
            cornerRadius: 6
          }
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: { color: tickColor, font: { size: 11 } }
          },
          y: {
            beginAtZero: true,
            ticks: {
              stepSize: 1,
              precision: 0,
              color: tickColor,
              font: { size: 11 }
            },
            grid: { color: gridColor }
          }
        }
      }
    });
  }

  async function renderDashboard(container) {
    const db = PersonalOS.core.db;
    const esc = PersonalOS.utils.escapeHtml;
    const dateUtil = PersonalOS.utils.date;

    const [
      tasks,
      projects,
      goals,
      ideas,
      notes,
      events,
      reminders,
      vocab,
      grammar,
      speaking,
      ieltsPractice,
      ieltsMocks,
      activities,
      syncQueue
    ] = await Promise.all([
      db.getAll('Tasks'),
      db.getAll('Projects'),
      db.getAll('Goals'),
      db.getAll('Ideas'),
      db.getAll('Notes'),
      db.getAll('Events'),
      db.getAll('Reminders'),
      db.getAll('EnglishVocabulary'),
      db.getAll('EnglishGrammar'),
      db.getAll('EnglishSpeaking'),
      db.getAll('IELTSPractice'),
      db.getAll('IELTSMockTests'),
      db.getAll('ActivityLogs'),
      db.getAll('SyncQueue')
    ]);

    const pendingTasks = tasks.filter((t) => t.status !== 'Completed' && t.status !== 'Cancelled');
    const completedTasks = tasks.filter((t) => t.status === 'Completed');
    const overdueTasks = pendingTasks.filter((t) => dateUtil.isOverdue(t.dueDate));
    const activeReminders = reminders.filter((r) => r.status === 'Active' || r.status === 'Snoozed');
    const priorityTasks = [...pendingTasks].sort((a, b) => {
      const order = { Critical: 0, High: 1, Medium: 2, Low: 3 };
      return (order[a.priority] ?? 9) - (order[b.priority] ?? 9);
    });

    const userName = PersonalOS.utils.storage.get(
      PersonalOS.CONFIG.STORAGE_KEYS.PROFILE_NAME,
      PersonalOS.CONFIG.DEFAULT_USER_NAME
    );
    const greeting = dateUtil.getGreeting();
    const nowFormatted = dateUtil.formatDateTime(new Date());
    const tz = dateUtil.getActiveTimezone();

    container.innerHTML = `
      <section class="dashboard-hero">
        <div>
          <h1 class="page-title">${esc(greeting)}, ${esc(userName)}</h1>
          <p class="hero-subtitle">${esc(nowFormatted)} (${esc(tz)}) • Live overview computed from IndexedDB (${esc(db.mode)})</p>
        </div>
        <div class="hero-actions">
          <button type="button" class="btn btn-primary" id="dash-quick-capture-btn">
            <i data-lucide="plus"></i>
            <span>Quick Capture</span>
          </button>
          <button type="button" class="btn btn-secondary" id="dash-reminder-btn">
            <i data-lucide="bell"></i>
            <span>Add Reminder</span>
          </button>
          <button type="button" class="btn btn-secondary" id="dash-vocab-btn">
            <i data-lucide="languages"></i>
            <span>Add Vocab</span>
          </button>
          <button type="button" class="btn btn-secondary" id="dash-settings-btn">
            <i data-lucide="database"></i>
            <span>DB Status</span>
          </button>
        </div>
      </section>

      <section class="kpi-grid" aria-label="Key Workload Metrics">
        <div class="kpi-card">
          <div class="kpi-top">
            <span>Pending Tasks</span>
            <span class="kpi-icon accent"><i data-lucide="check-square"></i></span>
          </div>
          <div class="kpi-number">${pendingTasks.length}</div>
          <div class="kpi-meta">${completedTasks.length} completed • ${overdueTasks.length} overdue</div>
        </div>

        <div class="kpi-card">
          <div class="kpi-top">
            <span>Active Projects &amp; Goals</span>
            <span class="kpi-icon success"><i data-lucide="target"></i></span>
          </div>
          <div class="kpi-number">${projects.length + goals.length}</div>
          <div class="kpi-meta">${projects.length} projects • ${goals.length} goals • ${ideas.length} ideas</div>
        </div>

        <div class="kpi-card">
          <div class="kpi-top">
            <span>English &amp; IELTS Records</span>
            <span class="kpi-icon english"><i data-lucide="languages"></i></span>
          </div>
          <div class="kpi-number">${vocab.length + grammar.length + speaking.length}</div>
          <div class="kpi-meta">${vocab.length} vocab • ${ieltsPractice.length + ieltsMocks.length} IELTS logs</div>
        </div>

        <div class="kpi-card">
          <div class="kpi-top">
            <span>Reminders &amp; Sync Queue</span>
            <span class="kpi-icon ${activeReminders.length > 0 ? 'danger' : 'accent'}"><i data-lucide="bell"></i></span>
          </div>
          <div class="kpi-number">${activeReminders.length}</div>
          <div class="kpi-meta">${syncQueue.length} local sync items • ${PersonalOS.core.schema.ALL_STORES.length} stores</div>
        </div>
      </section>

      <div class="dashboard-grid">
        <div class="dashboard-col">
          <!-- Command Center -->
          <div class="card">
            <div class="card-header">
              <div>
                <h2 class="card-title">Command Center — Today's Priorities</h2>
                <p class="text-xs text-muted">Highest-priority open responsibilities across university, PBC, Disha &amp; English</p>
              </div>
              <button type="button" class="btn btn-ghost" data-nav="tasks">View Tasks</button>
            </div>
            ${
              priorityTasks.length === 0
                ? `<div class="empty-state">
                     <div class="empty-state-icon"><i data-lucide="inbox"></i></div>
                     <div class="empty-state-title">No pending responsibilities recorded</div>
                     <p class="empty-state-desc">Personal OS shows only real stored data. Capture your first task to populate the Command Center.</p>
                     <button type="button" class="btn btn-primary" data-qc="task" style="margin-top:8px;">
                       <i data-lucide="plus"></i><span>Capture First Task</span>
                     </button>
                   </div>`
                : `<div class="record-list">
                    ${priorityTasks
                      .slice(0, 6)
                      .map(
                        (task) => `
                        <div class="record-row">
                          <div class="record-main">
                            <div class="record-title">${esc(task.title)}</div>
                            <div class="record-sub">${esc(task.category || 'General')} • Due ${esc(dateUtil.formatShortDate(task.dueDate))}</div>
                          </div>
                          <div style="display:flex;align-items:center;gap:8px;">
                            <span class="badge ${priorityBadgeClass(task.priority)}">${esc(task.priority)}</span>
                            <button type="button" class="btn btn-secondary" data-complete-task="${esc(task.id)}" title="Mark Completed">
                              <i data-lucide="check"></i>
                            </button>
                          </div>
                        </div>
                      `
                      )
                      .join('')}
                  </div>`
            }
          </div>

          <!-- Goal Progress Summary -->
          <div class="card">
            <div class="card-header">
              <div>
                <h2 class="card-title">Goal Progress Overview</h2>
                <p class="text-xs text-muted">Live progress from Goals &amp; Vision milestones</p>
              </div>
              <button type="button" class="btn btn-ghost" data-nav="goals">All Goals</button>
            </div>
            ${
              goals.length === 0
                ? `<div class="empty-state">
                     <p class="empty-state-desc">No goals defined yet. Set academic, career, English, or IELTS goals to track progress here.</p>
                     <button type="button" class="btn btn-secondary" data-nav="goals" style="margin-top:6px;">Open Goals &amp; Vision</button>
                   </div>`
                : `<div class="card-body" style="display:flex; flex-direction:column; gap:12px;">
                    ${goals
                      .slice(0, 4)
                      .map((g) => {
                        const pct = PersonalOS.modules.goals
                          ? PersonalOS.modules.goals.computeGoalProgress(g)
                          : Number(g.progress || 0);
                        return `
                          <div>
                            <div style="display:flex; justify-content:space-between; font-size:12px; margin-bottom:4px;">
                              <span style="font-weight:500;">${esc(g.title)} <span class="text-muted">(${esc(g.horizon)})</span></span>
                              <strong>${pct}%</strong>
                            </div>
                            <div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>
                          </div>
                        `;
                      })
                      .join('')}
                  </div>`
            }
          </div>

          <!-- Live Data Overview Chart -->
          <div class="card">
            <div class="card-header">
              <div>
                <h2 class="card-title">System Record Distribution</h2>
                <p class="text-xs text-muted">Live counts from IndexedDB stores (updates automatically on capture)</p>
              </div>
              <span class="badge badge-neutral">Live Data</span>
            </div>
            <div class="card-body">
              <div class="chart-container">
                <canvas id="dashboard-activity-chart" aria-label="System Record Distribution Chart"></canvas>
              </div>
            </div>
          </div>

          <!-- Recent Activity Log -->
          <div class="card">
            <div class="card-header">
              <h2 class="card-title">Recent Activity History</h2>
              <button type="button" class="btn btn-ghost" id="dash-view-all-activity">View All (${activities.length})</button>
            </div>
            ${
              activities.length === 0
                ? `<div class="empty-state">
                     <p class="empty-state-desc">Activity logs are recorded automatically when you create, update, or complete records.</p>
                   </div>`
                : `<div class="record-list">
                    ${activities
                      .slice(0, 5)
                      .map(
                        (act) => `
                        <div class="record-row">
                          <div class="record-main">
                            <div class="record-title">${esc(act.summary)}</div>
                            <div class="record-sub">${esc(dateUtil.formatDateTime(act.createdAt))}</div>
                          </div>
                          <span class="badge badge-neutral">${esc(act.action)}</span>
                        </div>
                      `
                      )
                      .join('')}
                  </div>`
            }
          </div>
        </div>

        <div class="dashboard-col">
          <!-- Upcoming Reminders -->
          <div class="card">
            <div class="card-header">
              <h2 class="card-title">Active Reminders</h2>
              <button type="button" class="btn btn-ghost" id="dash-open-reminders">Manage</button>
            </div>
            ${
              activeReminders.length === 0
                ? `<div class="empty-state">
                     <p class="empty-state-desc">No active reminders. Set reminders for deadlines, club meetings, or study sessions.</p>
                   </div>`
                : `<div class="record-list">
                    ${activeReminders
                      .slice(0, 5)
                      .map(
                        (r) => `
                        <div class="record-row">
                          <div class="record-main">
                            <div class="record-title">${esc(r.title)}</div>
                            <div class="record-sub">${esc(dateUtil.formatShortDate(r.remindAt))} ${esc(r.remindTime || '')}</div>
                          </div>
                          <button type="button" class="btn btn-secondary" data-dash-rem-done="${esc(r.id)}" title="Complete Reminder">
                            <i data-lucide="check"></i>
                          </button>
                        </div>
                      `
                      )
                      .join('')}
                  </div>`
            }
          </div>

          <!-- English & IELTS Centre Summary -->
          <div class="card english-strip">
            <div class="card-header">
              <div>
                <h2 class="card-title">English &amp; IELTS Overview</h2>
                <p class="text-xs text-muted">Dedicated English Language Development Centre</p>
              </div>
              <button type="button" class="btn btn-ghost" data-nav="english">Open</button>
            </div>
            <div class="card-body">
              <div class="english-stat-grid">
                <div class="english-stat-box">
                  <span class="text-xs text-muted">Vocabulary</span>
                  <strong>${vocab.length}</strong>
                </div>
                <div class="english-stat-box">
                  <span class="text-xs text-muted">Grammar</span>
                  <strong>${grammar.length}</strong>
                </div>
                <div class="english-stat-box">
                  <span class="text-xs text-muted">IELTS Logs</span>
                  <strong>${ieltsPractice.length + ieltsMocks.length}</strong>
                </div>
              </div>
              <div style="margin-top: 12px; display:flex; justify-content:space-between; align-items:center;">
                <span class="text-xs text-muted">4-Level Roadmap, SRS flashcards, 4-skills &amp; IELTS tracker active.</span>
                <button type="button" class="btn btn-secondary" data-qc="vocab">Log Word</button>
              </div>
            </div>
          </div>

          <!-- Quick Scratchpad Note (Real IndexedDB Persistence) -->
          <div class="card">
            <div class="card-header">
              <h2 class="card-title">Quick Note Capture</h2>
              <span class="badge badge-neutral">${notes.length} saved</span>
            </div>
            <div class="card-body">
              <form id="dash-quick-note-form" class="quick-note-box">
                <input class="form-input" id="dash-note-title" type="text" placeholder="Note title (e.g., HRM research angle)" required />
                <textarea class="form-textarea" id="dash-note-content" placeholder="Write a quick note to persist directly into IndexedDB..."></textarea>
                <div style="display:flex; justify-content:flex-end;">
                  <button type="submit" class="btn btn-primary">Save Note</button>
                </div>
              </form>
            </div>
          </div>

          <!-- Upcoming Deadlines & Commitments -->
          <div class="card">
            <div class="card-header">
              <h2 class="card-title">Upcoming Deadlines &amp; Meetings</h2>
              <button type="button" class="btn btn-ghost" data-nav="calendar">Calendar</button>
            </div>
            <div class="card-body">
              <div class="mini-stats-grid">
                <div class="mini-stat">
                  <div class="mini-stat-label">Overdue Tasks</div>
                  <div class="mini-stat-value">${overdueTasks.length}</div>
                </div>
                <div class="mini-stat">
                  <div class="mini-stat-label">Scheduled Events</div>
                  <div class="mini-stat-value">${events.length}</div>
                </div>
                <div class="mini-stat">
                  <div class="mini-stat-label">Future Ideas</div>
                  <div class="mini-stat-value">${ideas.length}</div>
                </div>
                <div class="mini-stat">
                  <div class="mini-stat-label">Saved Notes</div>
                  <div class="mini-stat-value">${notes.length}</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;

    // Wire interactive buttons
    container.querySelector('#dash-quick-capture-btn').addEventListener('click', () => {
      PersonalOS.components.quickCapture.open('task');
    });
    container.querySelector('#dash-reminder-btn').addEventListener('click', () => {
      PersonalOS.modules.reminders.openReminderModal(null);
    });
    container.querySelector('#dash-vocab-btn').addEventListener('click', () => {
      PersonalOS.components.quickCapture.open('vocab');
    });
    container.querySelector('#dash-settings-btn').addEventListener('click', () => {
      PersonalOS.router.navigate('settings');
    });
    container.querySelector('#dash-view-all-activity').addEventListener('click', () => {
      PersonalOS.modules.reminders.openActivityHistoryModal();
    });
    container.querySelector('#dash-open-reminders').addEventListener('click', () => {
      PersonalOS.modules.reminders.openRemindersCenter();
    });

    container.querySelectorAll('[data-nav]').forEach((btn) => {
      btn.addEventListener('click', () => PersonalOS.router.navigate(btn.dataset.nav));
    });
    container.querySelectorAll('[data-qc]').forEach((btn) => {
      btn.addEventListener('click', () => PersonalOS.components.quickCapture.open(btn.dataset.qc));
    });

    container.querySelectorAll('[data-complete-task]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = btn.dataset.completeTask;
        await PersonalOS.core.db.update('Tasks', id, { status: 'Completed' });
        PersonalOS.components.toast.show('Task marked as Completed.', 'success');
      });
    });

    container.querySelectorAll('[data-dash-rem-done]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        await PersonalOS.core.db.update('Reminders', btn.dataset.dashRemDone, { status: 'Completed' });
        PersonalOS.components.toast.show('Reminder completed.', 'success');
      });
    });

    const noteForm = container.querySelector('#dash-quick-note-form');
    noteForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const title = PersonalOS.utils.sanitizeText(container.querySelector('#dash-note-title').value, 200);
      const content = PersonalOS.utils.sanitizeText(container.querySelector('#dash-note-content').value, 2000);
      if (!title) return;
      await PersonalOS.core.db.create('Notes', {
        title,
        content,
        category: 'Personal',
        tags: ['quick-note']
      });
      PersonalOS.components.toast.show('Quick note saved to IndexedDB.', 'success');
    });

    renderActivityChart(container.querySelector('#dashboard-activity-chart'), {
      pendingTasks: pendingTasks.length,
      completedTasks: completedTasks.length,
      projects: projects.length,
      goals: goals.length,
      ideas: ideas.length,
      notes: notes.length,
      vocab: vocab.length
    });
  }

  PersonalOS.modules.dashboard = { render: renderDashboard, destroyCharts };
})(typeof window !== 'undefined' ? window : globalThis);
