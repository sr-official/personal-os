/* Personal OS — Milestone 4 Automated Verification Suite (Node.js) */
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
const vocabModule = require('../js/modules/vocabulary.js');
const writingModule = require('../js/modules/writing.js');
const englishModule = require('../js/modules/english-learning.js');
const ieltsModule = require('../js/modules/ielts.js');
const financeModule = require('../js/modules/finance.js');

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

  await test('Spaced repetition (SRS) schedules next review and tracks accuracy', () => {
    const initial = { easeFactor: 2.5, intervalDays: 0, repetitions: 0, reviewCount: 0, correctCount: 0 };
    const r1 = vocabModule.computeNextReview(initial, 'good', '2026-12-02');
    assert.strictEqual(r1.intervalDays, 1);
    assert.strictEqual(r1.reviewDate, '2026-12-03');
    assert.strictEqual(r1.correctCount, 1);

    const rAgain = vocabModule.computeNextReview(r1, 'again', '2026-12-03');
    assert.strictEqual(rAgain.repetitions, 0);
    assert.strictEqual(rAgain.intervalDays, 1);
    assert.strictEqual(rAgain.learningStatus, 'Learning');
  });

  await test('Writing centre preserves earlier drafts in revisionHistory on edit', () => {
    assert.strictEqual(writingModule.countWords('One two three four'), 4);
    const existing = { draft: 'First draft text here.', revisionHistory: [] };
    const history = writingModule.appendRevisionHistory(existing, 'Revised improved draft text here.');
    assert.strictEqual(history.length, 1);
    assert.strictEqual(history[0].content, 'First draft text here.');
  });

  await test('Daily English Practice Planner generates tasks/events idempotently without duplicates', async () => {
    const db = new DatabaseService();
    await db.init();
    globalThis.PersonalOS.core.db = db;

    const first = await englishModule.generateDailySchedule(englishModule.DEFAULT_PLANNER, '2026-12-02');
    assert.strictEqual(first.createdTasks, 6);
    assert.strictEqual(first.createdEvents, 6);

    const second = await englishModule.generateDailySchedule(englishModule.DEFAULT_PLANNER, '2026-12-02');
    assert.strictEqual(second.createdTasks, 0);
    assert.strictEqual(second.createdEvents, 0);
  });

  await test('IELTS overall band calculator rounds to nearest 0.5 accurately', () => {
    assert.strictEqual(ieltsModule.calculateOverallBand(7.0, 7.5, 6.5, 7.0), 7.0);
    assert.strictEqual(ieltsModule.calculateOverallBand(7.5, 7.5, 7.0, 7.0), 7.5); // 7.25 -> 7.5
    assert.strictEqual(ieltsModule.calculateOverallBand(6.5, 6.5, 6.0, 6.5), 6.5); // 6.375 -> 6.5
  });

  await test('Personal Finance BDT summary separates Income, Expenses, and Savings', () => {
    const summary = financeModule.computeFinanceSummary([
      { type: 'Income', amount: 20000 },
      { type: 'Expense', amount: 7500 },
      { type: 'Savings', amount: 5000 }
    ]);
    assert.strictEqual(summary.income, 20000);
    assert.strictEqual(summary.expenses, 7500);
    assert.strictEqual(summary.savings, 5000);
    assert.strictEqual(summary.balance, 7500);
  });

  await test('All 16 Milestone 4 module files exist', () => {
    const rootDir = path.resolve(__dirname, '..');
    const expected = [
      'js/modules/vocabulary.js',
      'js/modules/grammar.js',
      'js/modules/speaking.js',
      'js/modules/listening.js',
      'js/modules/reading.js',
      'js/modules/writing.js',
      'js/modules/pronunciation.js',
      'js/modules/english-learning.js',
      'js/modules/ielts.js',
      'js/modules/learning.js',
      'js/modules/notes.js',
      'js/modules/events.js',
      'js/modules/contacts.js',
      'js/modules/habits.js',
      'js/modules/finance.js',
      'js/modules/documents.js'
    ];
    for (const rel of expected) {
      assert.ok(fs.existsSync(path.join(rootDir, rel)), `Missing file: ${rel}`);
    }
  });

  console.log(`\nMilestone 4 Test Summary: ${passed} tests passed.`);
}

runTests();
