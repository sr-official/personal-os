/* Personal OS — Milestone 1 Automated Verification Suite (Node.js) */
'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');

// Load core modules
require('../js/config.js');
const { generateUUID } = require('../js/utils/uuid.js');
const { escapeHtml, sanitizeText, isValidUrl } = require('../js/utils/sanitize.js');
const storage = require('../js/utils/storage.js');
const dateUtil = require('../js/utils/date.js');
require('../js/core/event-bus.js');
const schema = require('../js/core/schema.js');
const { DatabaseService } = require('../js/core/db.js');
const theme = require('../js/core/theme.js');
const { Router } = require('../js/router.js');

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

  await test('Schema defines exactly 32 stores (20 Core + 12 English/IELTS)', () => {
    assert.strictEqual(schema.CORE_STORES.length, 20);
    assert.strictEqual(schema.ENGLISH_STORES.length, 12);
    assert.strictEqual(schema.ALL_STORES.length, 32);
    assert.ok(schema.STORE_NAMES.includes('Tasks'));
    assert.ok(schema.STORE_NAMES.includes('EnglishVocabulary'));
    assert.ok(schema.STORE_NAMES.includes('IELTSMockTests'));
  });

  await test('UUID generator creates unique v4 UUIDs', () => {
    const a = generateUUID();
    const b = generateUUID();
    assert.notStrictEqual(a, b);
    assert.match(a, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);
  });

  await test('XSS sanitization escapes HTML entities and validates URLs', () => {
    const escaped = escapeHtml('<script>alert("xss")</script>');
    assert.ok(!escaped.includes('<script>'));
    assert.ok(escaped.includes('&lt;script&gt;'));
    assert.strictEqual(sanitizeText('  hello  ', 10), 'hello');
    assert.strictEqual(isValidUrl('https://netlify.app'), true);
    assert.strictEqual(isValidUrl('javascript:alert(1)'), false);
  });

  await test('Date utility defaults to Asia/Dhaka and formats timestamps cleanly', () => {
    assert.strictEqual(dateUtil.getActiveTimezone(), 'Asia/Dhaka');
    const formatted = dateUtil.formatDateTime(new Date('2026-12-01T00:00:00Z'), 'Asia/Dhaka');
    assert.ok(formatted.includes('2026'));
    assert.match(dateUtil.getISODateToday('Asia/Dhaka'), /^\d{4}-\d{2}-\d{2}$/);
  });

  await test('DatabaseService CRUD, versioning, soft delete, ActivityLogs & SyncQueue', async () => {
    const db = new DatabaseService();
    const info = await db.init();
    assert.strictEqual(info.storeCount, 32);

    // Create
    const created = await db.create('Tasks', {
      title: 'Prepare HRM Case Study',
      priority: 'High',
      status: 'Not Started',
      category: 'University & HRM'
    });
    assert.ok(created.id);
    assert.strictEqual(created.version, 1);
    assert.strictEqual(created.deleted, false);

    // Read
    const fetched = await db.getById('Tasks', created.id);
    assert.strictEqual(fetched.title, 'Prepare HRM Case Study');

    // Update increments version
    const updated = await db.update('Tasks', created.id, { status: 'Completed' });
    assert.strictEqual(updated.version, 2);
    assert.strictEqual(updated.status, 'Completed');

    // ActivityLogs and SyncQueue populated
    const logs = await db.getAll('ActivityLogs');
    const queue = await db.getAll('SyncQueue');
    assert.ok(logs.length >= 2);
    assert.ok(queue.length >= 2);

    // Soft delete hides from active queries but preserves record in export
    await db.softDelete('Tasks', created.id);
    const activeTasks = await db.getAll('Tasks');
    assert.strictEqual(activeTasks.length, 0);
    const dump = await db.exportAll();
    assert.strictEqual(dump.stores.Tasks.length, 1);
    assert.strictEqual(dump.stores.Tasks[0].deleted, true);

    await db.clearAll();
    const afterClear = await db.getAll('Tasks', { includeDeleted: true });
    assert.strictEqual(afterClear.length, 0);
  });

  await test('Theme manager persists light/dark mode safely', () => {
    theme.apply('dark');
    assert.strictEqual(theme.get(), 'dark');
    theme.toggle();
    assert.strictEqual(theme.get(), 'light');
    assert.strictEqual(storage.get('personal_os_theme'), 'light');
  });

  await test('Router resolves valid routes and falls back to dashboard', () => {
    const router = new Router();
    assert.strictEqual(router.resolveRouteFromHash('#/english'), 'english');
    assert.strictEqual(router.resolveRouteFromHash('#/settings'), 'settings');
    assert.strictEqual(router.resolveRouteFromHash('#/unknown-route'), 'dashboard');
    assert.strictEqual(router.resolveRouteFromHash(''), 'dashboard');
  });

  await test('Required Milestone 1 project files exist', () => {
    const rootDir = path.resolve(__dirname, '..');
    const required = [
      'index.html',
      'manifest.json',
      'service-worker.js',
      'README.md',
      'docs/development-log.md',
      'css/reset.css',
      'css/variables.css',
      'css/themes.css',
      'css/dashboard.css',
      'css/responsive.css',
      'js/app.js',
      'js/router.js',
      'js/core/db.js',
      'js/core/schema.js',
      'js/modules/dashboard.js',
      'js/modules/settings.js'
    ];
    for (const rel of required) {
      assert.ok(fs.existsSync(path.join(rootDir, rel)), `Missing file: ${rel}`);
    }
  });

  console.log(`\nMilestone 1 Test Summary: ${passed} tests passed.`);
}

runTests();
