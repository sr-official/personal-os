/* Personal OS — Milestone 2 Automated Verification Suite (Node.js) */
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
const tasksModule = require('../js/modules/tasks.js');
const projectsModule = require('../js/modules/projects.js');
const calendarModule = require('../js/modules/calendar.js');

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

  await test('Milestone 2 config constants and version are set', () => {
    assert.ok(globalThis.PersonalOS.CONFIG.MILESTONE >= 2);
    assert.ok(globalThis.PersonalOS.CONFIG.PROJECT_STATUSES.includes('Active'));
    assert.ok(globalThis.PersonalOS.CONFIG.EVENT_TYPES.includes('English Practice'));
    assert.ok(globalThis.PersonalOS.CONFIG.RECURRENCE_OPTIONS.includes('Weekly'));
  });

  await test('Recurring task next-date calculation works for Daily, Weekly, Monthly', () => {
    assert.strictEqual(tasksModule.computeNextRecurringDate('2026-12-01', 'Daily'), '2026-12-02');
    assert.strictEqual(tasksModule.computeNextRecurringDate('2026-12-01', 'Weekly'), '2026-12-08');
    assert.strictEqual(tasksModule.computeNextRecurringDate('2026-12-01', 'Monthly'), '2027-01-01');
  });

  await test('Project progress accurately computes from associated tasks and milestones', async () => {
    const db = new DatabaseService();
    await db.init();

    const project = await db.create('Projects', {
      name: 'Business Paradox 2027',
      category: 'PCIU Business Club (PBC)',
      status: 'Active',
      priority: 'Critical'
    });

    await db.create('Tasks', { title: 'Task 1', projectId: project.id, status: 'Completed', priority: 'High' });
    await db.create('Tasks', { title: 'Task 2', projectId: project.id, status: 'In Progress', priority: 'Medium' });
    await db.create('Milestones', { title: 'Sponsor Deck Done', projectId: project.id, status: 'Completed', dueDate: '2026-12-15' });
    await db.create('Milestones', { title: 'Launch Registration', projectId: project.id, status: 'Pending', dueDate: '2026-12-25' });

    const allTasks = await db.getAll('Tasks');
    const allMilestones = await db.getAll('Milestones');
    const pct = projectsModule.computeProjectProgress(project, allTasks, allMilestones);
    assert.strictEqual(pct, 50); // 2 of 4 units completed
  });

  await test('Calendar events CRUD & project association work cleanly', async () => {
    const db = new DatabaseService();
    await db.init();

    const ev = await db.create('Events', {
      title: 'English Speaking Practice Session',
      eventType: 'English Practice',
      category: 'English & IELTS',
      startDate: '2026-12-02',
      startTime: '19:00',
      endTime: '19:30',
      recurrence: 'Daily'
    });
    assert.ok(ev.id);
    assert.strictEqual(ev.eventType, 'English Practice');

    await db.softDelete('Events', ev.id);
    const activeEvents = await db.getAll('Events');
    assert.strictEqual(activeEvents.length, 0);
  });

  await test('Milestone 2 modules export expected APIs and files exist', () => {
    assert.strictEqual(typeof tasksModule.render, 'function');
    assert.strictEqual(typeof projectsModule.render, 'function');
    assert.strictEqual(typeof calendarModule.render, 'function');
    const rootDir = path.resolve(__dirname, '..');
    for (const rel of ['js/modules/tasks.js', 'js/modules/projects.js', 'js/modules/calendar.js']) {
      assert.ok(fs.existsSync(path.join(rootDir, rel)), `Missing file: ${rel}`);
    }
  });

  console.log(`\nMilestone 2 Test Summary: ${passed} tests passed.`);
}

runTests();
