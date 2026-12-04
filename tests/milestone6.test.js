/* Personal OS — Milestone 6 Automated Verification Suite (Node.js) */
'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');

require('../js/config.js');
require('../js/utils/uuid.js');
require('../js/utils/sanitize.js');
require('../js/utils/storage.js');
require('../js/utils/date.js');
require('../js/core/event-bus.js');
require('../js/core/schema.js');
const { DatabaseService } = require('../js/core/db.js');
require('../js/modules/finance.js');
const analyticsModule = require('../js/modules/analytics.js');
const automationEngine = require('../js/services/automation-engine.js');
const aiProvider = require('../js/ai/ai-provider.js');

async function runTests() {
  let passed = 0;

  async function test(name, fn) {
    try {
      await fn();
      passed++;
      console.log(`PASS: ${name}`);
    } catch (err) {
      console.error(`FAIL: ${name}`);
      console.error(err);
      process.exitCode = 1;
    }
  }

  await test('Analytics computes real task completion, learning hours, and BDT balance accurately', () => {
    const metrics = analyticsModule.computeMetrics({
      tasks: [
        { status: 'Completed', updatedAt: '2026-12-02T00:00:00Z' },
        { status: 'In Progress', updatedAt: '2026-12-02T00:00:00Z' }
      ],
      projects: [{ id: 'p1' }],
      goals: [{ progress: 60 }, { progress: 100 }],
      learning: [{ studyHours: 4 }],
      vocab: [{ learningStatus: 'Mastered' }, { learningStatus: 'Learning' }],
      speaking: [{ durationMinutes: 30, date: '2026-12-02' }],
      listening: [{ durationMinutes: 30, date: '2026-12-02' }],
      reading: [],
      ieltsMocks: [{ overallBand: 7.0 }],
      transactions: [
        { type: 'Income', amount: 10000, date: '2026-12-02' },
        { type: 'Expense', amount: 4000, date: '2026-12-02' }
      ]
    }, 'all');

    assert.strictEqual(metrics.taskCompletionRate, 50);
    assert.strictEqual(metrics.avgGoalProgress, 80);
    assert.strictEqual(metrics.totalLearningHours, 5.0);
    assert.strictEqual(metrics.vocabMastered, 1);
    assert.strictEqual(metrics.finance.balance, 6000);
  });

  await test('AI Assistant local analyst grounds Facts in IndexedDB and separates Suggestions', async () => {
    const db = new DatabaseService();
    await db.init();
    globalThis.PersonalOS.core.db = db;

    await db.create('Tasks', { title: 'Prepare HR Analytics Deck', priority: 'Critical', status: 'In Progress', dueDate: '2026-12-01' });
    await db.create('EnglishVocabulary', { word: 'Coherent', meaning: 'Logical and consistent', reviewDate: '2026-12-01' });

    const res = await aiProvider.ask('Daily plan and workload prioritization');
    assert.ok(Array.isArray(res.facts) && res.facts.length > 0);
    assert.ok(Array.isArray(res.suggestions) && res.suggestions.length > 0);
    assert.ok(res.facts.some((f) => f.includes('Open tasks: 1')));

    const engRes = await aiProvider.ask('English vocabulary suggestions');
    assert.ok(engRes.facts.some((f) => f.includes('1 word(s) stored')));
  });

  await test('Automation engine proposes actions without auto-mutating until explicit user approval', async () => {
    const db = new DatabaseService();
    await db.init();
    globalThis.PersonalOS.core.db = db;

    await db.create('EnglishVocabulary', { word: 'Pragmatic', meaning: 'Practical', reviewDate: '2026-12-01' });
    const proposals = await automationEngine.evaluateRules();
    const vocabProp = proposals.find((p) => p.ruleId === 'rule-vocab-revision');
    assert.ok(vocabProp, 'Expected vocabulary revision proposal');

    // Before approval: zero tasks created
    assert.strictEqual((await db.getAll('Tasks')).length, 0);

    // After explicit approval: task created and logged
    await automationEngine.approveAndExecute(vocabProp);
    assert.strictEqual((await db.getAll('Tasks')).length, 1);
    const logs = await db.getAll('ActivityLogs');
    assert.ok(logs.some((l) => l.action === 'automation_approved'));
  });

  await test('Release artifacts (netlify.toml, security-review.md, all Milestone 6 modules) exist', () => {
    const rootDir = path.resolve(__dirname, '..');
    for (const rel of [
      'netlify.toml',
      'docs/security-review.md',
      'js/modules/analytics.js',
      'js/modules/ai-assistant.js',
      'js/ai/ai-provider.js',
      'js/services/automation-engine.js'
    ]) {
      assert.ok(fs.existsSync(path.join(rootDir, rel)), `Missing file: ${rel}`);
    }
  });

  console.log(`\nMilestone 6 Test Summary: ${passed} tests passed.`);
}

runTests();
