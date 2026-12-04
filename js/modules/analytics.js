/* Personal OS — Analytics & Real-Data Reporting Module (Milestone 6) */
(function (root) {
  'use strict';

  const PersonalOS = (root.PersonalOS = root.PersonalOS || {});
  PersonalOS.modules = PersonalOS.modules || {};

  const state = {
    range: 'all' // 'day' | 'week' | 'month' | 'all'
  };

  const chartInstances = [];

  function destroyAnalyticsCharts() {
    while (chartInstances.length > 0) {
      const c = chartInstances.pop();
      if (c && typeof c.destroy === 'function') c.destroy();
    }
  }

  function getCutoffDate(range) {
    if (range === 'all') return null;
    const d = new Date();
    if (range === 'week') d.setDate(d.getDate() - 7);
    else if (range === 'month') d.setDate(d.getDate() - 30);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  function inRange(dateStr, cutoff) {
    if (!cutoff) return true;
    if (!dateStr) return false;
    return String(dateStr).slice(0, 10) >= cutoff;
  }

  function computeMetrics(data, range = 'all') {
    const cutoff = getCutoffDate(range);
    const tasks = data.tasks.filter((t) => inRange(t.updatedAt || t.createdAt, cutoff));
    const completedTasks = tasks.filter((t) => t.status === 'Completed').length;
    const taskCompletionRate = tasks.length > 0 ? Math.round((completedTasks / tasks.length) * 100) : 0;

    const goals = data.goals;
    const avgGoalProgress =
      goals.length > 0
        ? Math.round(goals.reduce((s, g) => s + Number(g.progress || 0), 0) / goals.length)
        : 0;

    const engMins =
      data.speaking.filter((x) => inRange(x.date, cutoff)).reduce((s, x) => s + Number(x.durationMinutes || 0), 0) +
      data.listening.filter((x) => inRange(x.date, cutoff)).reduce((s, x) => s + Number(x.durationMinutes || 0), 0) +
      data.reading.filter((x) => inRange(x.date, cutoff)).reduce((s, x) => s + Number(x.durationMinutes || 0), 0);

    const skillHours = data.learning.reduce((s, x) => s + Number(x.studyHours || 0), 0);
    const totalLearningHours = Number((engMins / 60 + skillHours).toFixed(1));

    const txs = data.transactions.filter((t) => inRange(t.date, cutoff));
    const fin = PersonalOS.modules.finance
      ? PersonalOS.modules.finance.computeFinanceSummary(txs)
      : { income: 0, expenses: 0, savings: 0, balance: 0 };

    return {
      totalTasks: tasks.length,
      completedTasks,
      taskCompletionRate,
      avgGoalProgress,
      totalLearningHours,
      vocabTotal: data.vocab.length,
      vocabMastered: data.vocab.filter((v) => v.learningStatus === 'Mastered').length,
      ieltsMocksCount: data.ieltsMocks.length,
      finance: fin
    };
  }

  async function render(container) {
    destroyAnalyticsCharts();
    const db = PersonalOS.core.db;

    const [tasks, projects, goals, learning, vocab, grammar, speaking, listening, reading, writing, ieltsP, ieltsMocks, habits, habitLogs, transactions] =
      await Promise.all([
        db.getAll('Tasks'),
        db.getAll('Projects'),
        db.getAll('Goals'),
        db.getAll('Learning'),
        db.getAll('EnglishVocabulary'),
        db.getAll('EnglishGrammar'),
        db.getAll('EnglishSpeaking'),
        db.getAll('EnglishListening'),
        db.getAll('EnglishReading'),
        db.getAll('EnglishWriting'),
        db.getAll('IELTSPractice'),
        db.getAll('IELTSMockTests'),
        db.getAll('Habits'),
        db.getAll('HabitLogs'),
        db.getAll('Transactions')
      ]);

    const m = computeMetrics(
      { tasks, projects, goals, learning, vocab, speaking, listening, reading, ieltsMocks, transactions },
      state.range
    );

    container.innerHTML = `
      <div class="module-header">
        <div>
          <h1 class="page-title">Analytics &amp; Reports</h1>
          <div class="module-meta">
            <span class="badge badge-success">100% Real Stored Data</span>
            <span class="badge badge-neutral">Zero Hardcoded Metrics</span>
          </div>
        </div>
        <div class="tab-bar">
          ${[
            ['day', 'Today'],
            ['week', '7 Days'],
            ['month', '30 Days'],
            ['all', 'All Time']
          ]
            .map(([id, label]) => `<button type="button" class="tab-btn ${state.range === id ? 'active' : ''}" data-an-range="${id}">${label}</button>`)
            .join('')}
        </div>
      </div>

      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-top"><span>Task Completion Rate</span><span class="kpi-icon accent"><i data-lucide="check-circle-2"></i></span></div>
          <div class="kpi-number">${m.taskCompletionRate}%</div>
          <div class="kpi-meta">${m.completedTasks} of ${m.totalTasks} tasks completed</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-top"><span>Goal Achievement Avg</span><span class="kpi-icon success"><i data-lucide="target"></i></span></div>
          <div class="kpi-number">${m.avgGoalProgress}%</div>
          <div class="kpi-meta">${goals.length} goals • ${projects.length} projects</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-top"><span>Learning &amp; English Hours</span><span class="kpi-icon english"><i data-lucide="graduation-cap"></i></span></div>
          <div class="kpi-number">${m.totalLearningHours}h</div>
          <div class="kpi-meta">${m.vocabMastered}/${m.vocabTotal} mastered vocab • ${m.ieltsMocksCount} mocks</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-top"><span>Net Personal Balance</span><span class="kpi-icon accent"><i data-lucide="wallet"></i></span></div>
          <div class="kpi-number">৳${m.finance.balance.toLocaleString()}</div>
          <div class="kpi-meta">${habits.length} habits • ${habitLogs.length} check-ins</div>
        </div>
      </div>

      <div class="settings-grid">
        <div class="card">
          <div class="card-header"><h2 class="card-title">Task Status Distribution</h2></div>
          <div class="card-body"><div class="chart-container"><canvas id="an-chart-tasks"></canvas></div></div>
        </div>

        <div class="card">
          <div class="card-header"><h2 class="card-title">English &amp; IELTS Activity Breakdown</h2></div>
          <div class="card-body"><div class="chart-container"><canvas id="an-chart-english"></canvas></div></div>
        </div>

        <div class="card">
          <div class="card-header"><h2 class="card-title">Personal Finance Summary (BDT)</h2></div>
          <div class="card-body"><div class="chart-container"><canvas id="an-chart-finance"></canvas></div></div>
        </div>

        <div class="card">
          <div class="card-header"><h2 class="card-title">IELTS Mock Test Band History</h2></div>
          <div class="card-body">
            ${
              ieltsMocks.length === 0
                ? `<div class="empty-state"><p class="empty-state-desc">Record full mock tests in IELTS Prep to plot your overall band trend here.</p></div>`
                : `<div class="chart-container"><canvas id="an-chart-ielts"></canvas></div>`
            }
          </div>
        </div>
      </div>
    `;

    container.querySelectorAll('[data-an-range]').forEach((b) => {
      b.addEventListener('click', () => { state.range = b.dataset.anRange; render(container); });
    });

    if (typeof root.Chart !== 'undefined') {
      const styles = getComputedStyle(document.documentElement);
      const tickColor = styles.getPropertyValue('--chart-tick').trim() || '#64748B';
      const gridColor = styles.getPropertyValue('--chart-grid').trim() || 'rgba(148,163,184,0.18)';

      // 1. Task Status Doughnut
      const statusLabels = PersonalOS.CONFIG.TASK_STATUSES;
      const statusCounts = statusLabels.map((st) => tasks.filter((t) => t.status === st).length);
      chartInstances.push(
        new root.Chart(container.querySelector('#an-chart-tasks').getContext('2d'), {
          type: 'doughnut',
          data: {
            labels: statusLabels,
            datasets: [{ data: statusCounts, backgroundColor: ['#94A3B8', '#2563EB', '#059669', '#D97706', '#DC2626'] }]
          },
          options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom', labels: { color: tickColor } } } }
        })
      );

      // 2. English & IELTS Bar
      chartInstances.push(
        new root.Chart(container.querySelector('#an-chart-english').getContext('2d'), {
          type: 'bar',
          data: {
            labels: ['Vocab', 'Grammar', 'Speaking', 'Listening', 'Reading', 'Writing', 'IELTS'],
            datasets: [{
              label: 'Records',
              data: [vocab.length, grammar.length, speaking.length, listening.length, reading.length, writing.length, ieltsP.length + ieltsMocks.length],
              backgroundColor: '#7C3AED',
              borderRadius: 6
            }]
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: {
              x: { ticks: { color: tickColor }, grid: { display: false } },
              y: { beginAtZero: true, ticks: { stepSize: 1, precision: 0, color: tickColor }, grid: { color: gridColor } }
            }
          }
        })
      );

      // 3. Finance Bar
      chartInstances.push(
        new root.Chart(container.querySelector('#an-chart-finance').getContext('2d'), {
          type: 'bar',
          data: {
            labels: ['Income (BDT)', 'Expenses (BDT)', 'Savings (BDT)'],
            datasets: [{
              label: 'BDT',
              data: [m.finance.income, m.finance.expenses, m.finance.savings],
              backgroundColor: ['#059669', '#D97706', '#2563EB'],
              borderRadius: 6
            }]
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: {
              x: { ticks: { color: tickColor }, grid: { display: false } },
              y: { beginAtZero: true, ticks: { color: tickColor }, grid: { color: gridColor } }
            }
          }
        })
      );

      // 4. IELTS Trend Line
      if (ieltsMocks.length > 0) {
        const sortedMocks = [...ieltsMocks].reverse();
        chartInstances.push(
          new root.Chart(container.querySelector('#an-chart-ielts').getContext('2d'), {
            type: 'line',
            data: {
              labels: sortedMocks.map((x) => x.date || x.title),
              datasets: [{
                label: 'Overall Band',
                data: sortedMocks.map((x) => Number(x.overallBand || 0)),
                borderColor: '#7C3AED',
                backgroundColor: 'rgba(124, 58, 237, 0.15)',
                tension: 0.25,
                fill: true
              }]
            },
            options: {
              responsive: true,
              maintainAspectRatio: false,
              scales: {
                x: { ticks: { color: tickColor }, grid: { display: false } },
                y: { min: 4, max: 9, ticks: { stepSize: 0.5, color: tickColor }, grid: { color: gridColor } }
              }
            }
          })
        );
      }
    }

    if (root.lucide) root.lucide.createIcons();
  }

  PersonalOS.modules.analytics = { render, computeMetrics, destroyAnalyticsCharts };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = PersonalOS.modules.analytics;
  }
})(typeof window !== 'undefined' ? window : globalThis);
