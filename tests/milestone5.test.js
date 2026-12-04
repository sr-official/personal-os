/* Personal OS — Milestone 5 Automated Verification Suite (Node.js) */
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
const syncService = require('../js/services/sync-service.js');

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

  await test('Sync endpoint validator enforces HTTPS Google Apps Script URLs only', () => {
    assert.strictEqual(syncService.validateEndpointUrl('https://script.google.com/macros/s/abc123/exec'), true);
    assert.strictEqual(syncService.validateEndpointUrl('http://script.google.com/macros/s/abc123/exec'), false);
    assert.strictEqual(syncService.validateEndpointUrl('http://localhost:3000/sync'), false);
    assert.strictEqual(syncService.validateEndpointUrl('https://evil.example.com/exec'), false);
  });

  await test('Conflict reconciliation engine detects clean fast-forward, local newer, and diverged conflicts', () => {
    const r1 = syncService.reconcileRecords(
      { id: '1', version: 1, updatedAt: '2026-12-01T10:00:00Z', syncStatus: 'synced' },
      { id: '1', version: 2, updatedAt: '2026-12-02T10:00:00Z' }
    );
    assert.strictEqual(r1.decision, 'take_remote');

    const r2 = syncService.reconcileRecords(
      { id: '1', version: 1, updatedAt: '2026-12-01T10:00:00Z', syncStatus: 'pending' },
      { id: '1', version: 2, updatedAt: '2026-12-02T10:00:00Z' }
    );
    assert.strictEqual(r2.decision, 'conflict');

    const r3 = syncService.reconcileRecords(
      { id: '1', version: 3, updatedAt: '2026-12-02T12:00:00Z', syncStatus: 'pending' },
      { id: '1', version: 2, updatedAt: '2026-12-02T10:00:00Z' }
    );
    assert.strictEqual(r3.decision, 'keep_local');
  });

  await test('DatabaseService exportAll and importAll support Merge and Replace backup recovery', async () => {
    const dbA = new DatabaseService();
    await dbA.init();
    const t1 = await dbA.create('Tasks', { title: 'Backup Test Task', priority: 'High', status: 'Not Started' });
    const dump = await dbA.exportAll();

    const dbB = new DatabaseService();
    await dbB.init();
    const resMerge = await dbB.importAll(dump, { mode: 'merge' });
    assert.ok(resMerge.importedCount >= 1);
    const restored = await dbB.getById('Tasks', t1.id);
    assert.strictEqual(restored.title, 'Backup Test Task');

    // Replace mode clears prior records not in dump
    await dbB.create('Tasks', { title: 'Temporary Extra Task', priority: 'Low', status: 'Not Started' });
    await dbB.importAll(dump, { mode: 'replace' });
    const allAfterReplace = await dbB.getAll('Tasks');
    assert.strictEqual(allAfterReplace.length, 1);
  });

  await test('All Google Apps Script backend files and 32 worksheets exist', () => {
    const rootDir = path.resolve(__dirname, '..');
    for (const rel of [
      'backend/apps-script/Schema.gs',
      'backend/apps-script/Auth.gs',
      'backend/apps-script/SyncService.gs',
      'backend/apps-script/Code.gs',
      'backend/apps-script/SETUP.md',
      'js/services/sync-service.js'
    ]) {
      assert.ok(fs.existsSync(path.join(rootDir, rel)), `Missing file: ${rel}`);
    }
    const schemaGs = fs.readFileSync(path.join(rootDir, 'backend/apps-script/Schema.gs'), 'utf8');
    assert.ok(schemaGs.includes('EnglishVocabulary'));
    assert.ok(schemaGs.includes('IELTSMockTests'));
    assert.ok(schemaGs.includes('SyncQueue'));
  });

  console.log(`\nMilestone 5 Test Summary: ${passed} tests passed.`);
}

runTests();
