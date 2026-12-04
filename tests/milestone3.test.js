/* Personal OS — Milestone 3 Automated Verification Suite (Node.js) */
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
const goalsModule = require('../js/modules/goals.js');
const ideasModule = require('../js/modules/ideas.js');
const remindersModule = require('../js/modules/reminders.js');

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

  await test('Milestone 3 config constants and version are set', () => {
    assert.ok(globalThis.PersonalOS.CONFIG.MILESTONE >= 3);
    assert.ok(globalThis.PersonalOS.CONFIG.GOAL_HORIZONS.includes('Long-Term'));
    assert.ok(globalThis.PersonalOS.CONFIG.GOAL_DOMAINS.includes('IELTS'));
    assert.ok(globalThis.PersonalOS.CONFIG.IDEA_STATUSES.includes('Promoted'));
  });

  await test('Goal progress auto-calculates from measurable milestones or falls back to manual progress', () => {
    const withMs = {
      milestones: [
        { id: '1', title: 'Complete 4 mock tests', done: true },
        { id: '2', title: 'Write 10 Task 2 essays', done: true },
        { id: '3', title: 'Record 15 speaking prompts', done: false },
        { id: '4', title: 'Review error log', done: false }
      ],
      progress: 0
    };
    assert.strictEqual(goalsModule.computeGoalProgress(withMs), 50);
    assert.strictEqual(goalsModule.computeGoalProgress({ milestones: [], progress: 75 }), 75);
  });

  await test('Ideas promote cleanly to Tasks, Events, and Projects and record ActivityLogs', async () => {
    const db = new DatabaseService();
    await db.init();
    globalThis.PersonalOS.core.db = db;

    const idea1 = await db.create('Ideas', {
      title: 'Regional HR Case Workshop',
      category: 'PCIU Business Club (PBC)',
      priority: 'High',
      status: 'Captured',
      targetDate: '2027-01-15',
      description: 'Host a case workshop for BBA students.'
    });

    const task = await ideasModule.promoteIdeaToTask(idea1);
    assert.strictEqual(task.title, 'Regional HR Case Workshop');
    const updatedIdea1 = await db.getById('Ideas', idea1.id);
    assert.strictEqual(updatedIdea1.status, 'Promoted');
    assert.strictEqual(updatedIdea1.promotedToType, 'Task');

    const idea2 = await db.create('Ideas', {
      title: 'Scholarship Research Cohort',
      category: 'Career & HR Prep',
      priority: 'Medium',
      status: 'Exploring'
    });
    const proj = await ideasModule.promoteIdeaToProject(idea2);
    assert.strictEqual(proj.name, 'Scholarship Research Cohort');

    const logs = await db.getAll('ActivityLogs');
    assert.ok(logs.length >= 4);
  });

  await test('Reminder snooze increments date by 1 day cleanly', () => {
    assert.strictEqual(remindersModule.snoozeDateByOneDay('2026-12-02'), '2026-12-03');
    assert.strictEqual(remindersModule.snoozeDateByOneDay('2026-12-31'), '2027-01-01');
  });

  await test('Milestone 3 module files exist and export expected APIs', () => {
    assert.strictEqual(typeof goalsModule.render, 'function');
    assert.strictEqual(typeof ideasModule.render, 'function');
    assert.strictEqual(typeof remindersModule.openRemindersCenter, 'function');
    const rootDir = path.resolve(__dirname, '..');
    for (const rel of ['js/modules/goals.js', 'js/modules/ideas.js', 'js/modules/reminders.js']) {
      assert.ok(fs.existsSync(path.join(rootDir, rel)), `Missing file: ${rel}`);
    }
  });

  console.log(`\nMilestone 3 Test Summary: ${passed} tests passed.`);
}

runTests();
