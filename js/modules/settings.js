/* Personal OS — Settings, Cloud Sync, Conflict Resolution & Backup/Restore (Milestone 5) */
(function (root) {
  'use strict';

  const PersonalOS = (root.PersonalOS = root.PersonalOS || {});
  PersonalOS.modules = PersonalOS.modules || {};

  async function renderSettings(container) {
    const db = PersonalOS.core.db;
    const esc = PersonalOS.utils.escapeHtml;
    const cfg = PersonalOS.CONFIG;
    const syncSvc = PersonalOS.services.sync;
    const syncCfg = syncSvc.getConfig();

    const [storeCounts, syncQueue] = await Promise.all([
      db.getStoreCounts(),
      db.getAll('SyncQueue')
    ]);
    const pendingSync = syncQueue.filter((q) => q.status === 'pending');
    const conflicts = syncQueue.filter((q) => q.status === 'conflict');

    const currentTheme = PersonalOS.core.theme.get();
    const profileName = PersonalOS.utils.storage.get(cfg.STORAGE_KEYS.PROFILE_NAME, cfg.DEFAULT_USER_NAME);
    const timezone = PersonalOS.utils.storage.get(cfg.STORAGE_KEYS.TIMEZONE, cfg.DEFAULT_TIMEZONE);
    const currency = PersonalOS.utils.storage.get(cfg.STORAGE_KEYS.CURRENCY, cfg.DEFAULT_CURRENCY);

    const storePillsHtml = Object.entries(storeCounts)
      .map(
        ([name, count]) => `
        <div class="store-pill">
          <span>${esc(name)}</span>
          <span class="store-pill-count">${count}</span>
        </div>
      `
      )
      .join('');

    container.innerHTML = `
      <div class="module-header">
        <div>
          <h1 class="page-title">Settings, Cloud Sync &amp; Data Management</h1>
          <div class="module-meta">
            <span class="badge badge-success">Storage: ${esc(db.mode.toUpperCase())}</span>
            <span class="badge badge-neutral">${Object.keys(storeCounts).length} Schema Stores</span>
            <span class="badge ${pendingSync.length > 0 ? 'badge-warning' : 'badge-neutral'}">${pendingSync.length} Pending Sync</span>
            ${conflicts.length > 0 ? `<span class="badge badge-danger">${conflicts.length} Conflict(s)</span>` : ''}
          </div>
        </div>
      </div>

      <div class="settings-grid">
        <!-- Cloud Sync Configuration -->
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">Google Sheets Cloud Sync (Apps Script)</h2>
              <p class="text-xs text-muted">Tokens stay in memory only and are never hardcoded in source code.</p>
            </div>
            <span class="badge ${syncCfg.endpointUrl ? 'badge-primary' : 'badge-neutral'}">${syncCfg.endpointUrl ? 'Configured' : 'Local Only'}</span>
          </div>
          <div class="card-body">
            <form id="settings-sync-form">
              <div class="form-group">
                <label class="form-label" for="sync-url">Apps Script Web App URL (https://script.google.com/...)</label>
                <input class="form-input" id="sync-url" type="url" value="${esc(syncCfg.endpointUrl)}" placeholder="https://script.google.com/macros/s/.../exec" />
              </div>
              <div class="form-group">
                <label class="form-label" for="sync-token">Personal Access Token (Session Only ${syncCfg.hasToken ? '• Active' : ''})</label>
                <input class="form-input" id="sync-token" type="password" placeholder="${syncCfg.hasToken ? '•••••••• (token active for session)' : 'Enter PERSONAL_OS_API_TOKEN'}" autocomplete="off" />
              </div>
              <div style="display:flex; gap:8px; flex-wrap:wrap; align-items:center;">
                <button type="submit" class="btn btn-secondary">Save Sync Config</button>
                <button type="button" class="btn btn-secondary" id="btn-sync-test">Test Connection</button>
                <button type="button" class="btn btn-primary" id="btn-sync-now">Sync Now</button>
              </div>
              <p class="text-xs text-muted" style="margin-top:10px;">
                Last synced: ${syncCfg.lastSyncAt ? esc(PersonalOS.utils.date.formatDateTime(syncCfg.lastSyncAt)) : 'Never'} • See <code>backend/apps-script/SETUP.md</code> to deploy your private sheet.
              </p>
            </form>
          </div>
        </div>

        <!-- Backup & Restore -->
        <div class="card">
          <div class="card-header">
            <h2 class="card-title">Backup, Restore &amp; Appearance</h2>
          </div>
          <div class="card-body">
            <div class="form-group">
              <label class="form-label">Interface Theme</label>
              <div style="display:flex; gap:8px;">
                <button type="button" class="btn ${currentTheme === 'light' ? 'btn-primary' : 'btn-secondary'}" data-set-theme="light">
                  <i data-lucide="sun"></i><span>Light Mode</span>
                </button>
                <button type="button" class="btn ${currentTheme === 'dark' ? 'btn-primary' : 'btn-secondary'}" data-set-theme="dark">
                  <i data-lucide="moon"></i><span>Dark Mode</span>
                </button>
              </div>
            </div>

            <div class="form-group">
              <label class="form-label">JSON Backup &amp; Recovery</label>
              <div style="display:flex; gap:8px; flex-wrap:wrap; align-items:center;">
                <button type="button" class="btn btn-primary" id="btn-export-json">
                  <i data-lucide="download"></i><span>Export JSON Backup</span>
                </button>
                <select class="filter-select" id="restore-mode" aria-label="Restore mode">
                  <option value="merge">Import Mode: Merge</option>
                  <option value="replace">Import Mode: Replace All</option>
                </select>
                <label class="btn btn-secondary" for="input-restore-json" style="cursor:pointer;">
                  <i data-lucide="upload"></i><span>Restore JSON</span>
                </label>
                <input id="input-restore-json" type="file" accept=".json,application/json" style="display:none;" />
              </div>
            </div>

            <div class="form-group" style="margin-bottom:0;">
              <button type="button" class="btn btn-danger" id="btn-clear-db">
                <i data-lucide="trash-2"></i><span>Clear Local Database</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      ${
        conflicts.length > 0
          ? `<div class="card" style="margin-top:20px; border-color:var(--status-danger);">
               <div class="card-header">
                 <h2 class="card-title" style="color:var(--status-danger);">Sync Conflicts Requiring Resolution (${conflicts.length})</h2>
               </div>
               <div class="record-list">
                 ${conflicts.map((c) => `
                   <div class="record-row">
                     <div class="record-main">
                       <div class="record-title">${esc(c.storeName)} • Record ${esc(c.entityId)}</div>
                       <div class="record-sub">Local v${c.entityVersion || 1} vs Cloud v${(c.remoteRecord && c.remoteRecord.version) || '?'}</div>
                     </div>
                     <div style="display:flex; gap:6px;">
                       <button type="button" class="btn btn-secondary" data-resolve-local="${esc(c.id)}">Keep Local</button>
                       <button type="button" class="btn btn-primary" data-resolve-remote="${esc(c.id)}">Keep Cloud</button>
                     </div>
                   </div>
                 `).join('')}
               </div>
             </div>`
          : ''
      }

      <div class="card" style="margin-top:20px;">
        <div class="card-header"><h2 class="card-title">User Profile &amp; Regional Defaults</h2></div>
        <div class="card-body">
          <form id="settings-profile-form">
            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="set-profile-name">Display Name</label>
                <input class="form-input" id="set-profile-name" type="text" value="${esc(profileName)}" required />
              </div>
              <div class="form-group">
                <label class="form-label" for="set-timezone">Default Timezone</label>
                <select class="form-select" id="set-timezone">
                  <option value="Asia/Dhaka" ${timezone === 'Asia/Dhaka' ? 'selected' : ''}>Asia/Dhaka (BST, UTC+6)</option>
                  <option value="UTC" ${timezone === 'UTC' ? 'selected' : ''}>UTC</option>
                  <option value="Europe/Zurich" ${timezone === 'Europe/Zurich' ? 'selected' : ''}>Europe/Zurich</option>
                  <option value="Europe/London" ${timezone === 'Europe/London' ? 'selected' : ''}>Europe/London</option>
                </select>
              </div>
            </div>
            <div class="form-group">
              <label class="form-label" for="set-currency">Default Currency</label>
              <select class="form-select" id="set-currency" style="max-width:240px;">
                <option value="BDT" ${currency === 'BDT' ? 'selected' : ''}>BDT (৳)</option>
                <option value="USD" ${currency === 'USD' ? 'selected' : ''}>USD ($)</option>
                <option value="EUR" ${currency === 'EUR' ? 'selected' : ''}>EUR (€)</option>
              </select>
            </div>
            <button type="submit" class="btn btn-primary">Save Preferences</button>
          </form>
        </div>
      </div>

      <div class="card" style="margin-top: 20px;">
        <div class="card-header">
          <div>
            <h2 class="card-title">IndexedDB Schema Diagnostics (32 Object Stores)</h2>
            <p class="text-xs text-muted">20 Core Operational Stores + 12 Dedicated English &amp; IELTS Stores</p>
          </div>
          <span class="badge badge-primary">v${cfg.DB_VERSION}</span>
        </div>
        <div class="card-body">
          <div class="store-pill-grid">${storePillsHtml}</div>
        </div>
      </div>
    `;

    // Sync Form Handlers
    container.querySelector('#settings-sync-form').addEventListener('submit', (e) => {
      e.preventDefault();
      try {
        syncSvc.saveConfig(
          container.querySelector('#sync-url').value,
          container.querySelector('#sync-token').value
        );
        PersonalOS.components.toast.show('Cloud sync configuration saved for this session.', 'success');
        renderSettings(container);
      } catch (err) {
        PersonalOS.components.toast.show(err.message, 'danger');
      }
    });

    container.querySelector('#btn-sync-test').addEventListener('click', async () => {
      try {
        const res = await syncSvc.testConnection();
        PersonalOS.components.toast.show(`Connected to ${res.service} (${res.worksheets} sheets).`, 'success');
      } catch (err) {
        PersonalOS.components.toast.show(err.message, 'warning');
      }
    });

    container.querySelector('#btn-sync-now').addEventListener('click', async () => {
      try {
        const res = await syncSvc.syncNow();
        PersonalOS.components.toast.show(
          `Sync complete: ${res.pushed} pushed, ${res.merged} pulled, ${res.conflicts} conflict(s).`,
          res.conflicts > 0 ? 'warning' : 'success'
        );
        renderSettings(container);
      } catch (err) {
        PersonalOS.components.toast.show(err.message, 'warning');
      }
    });

    container.querySelectorAll('[data-resolve-local]').forEach((b) => {
      b.addEventListener('click', async () => {
        await syncSvc.resolveConflict(b.dataset.resolveLocal, 'local');
        PersonalOS.components.toast.show('Conflict resolved using Local version.', 'success');
        renderSettings(container);
      });
    });

    container.querySelectorAll('[data-resolve-remote]').forEach((b) => {
      b.addEventListener('click', async () => {
        await syncSvc.resolveConflict(b.dataset.resolveRemote, 'remote');
        PersonalOS.components.toast.show('Conflict resolved using Cloud version.', 'success');
        renderSettings(container);
      });
    });

    // Profile Form
    container.querySelector('#settings-profile-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const nextName = PersonalOS.utils.sanitizeText(container.querySelector('#set-profile-name').value, 80) || cfg.DEFAULT_USER_NAME;
      PersonalOS.utils.storage.set(cfg.STORAGE_KEYS.PROFILE_NAME, nextName);
      PersonalOS.utils.storage.set(cfg.STORAGE_KEYS.TIMEZONE, container.querySelector('#set-timezone').value);
      PersonalOS.utils.storage.set(cfg.STORAGE_KEYS.CURRENCY, container.querySelector('#set-currency').value);
      const sidebarUser = document.getElementById('sidebar-user-name');
      if (sidebarUser) sidebarUser.textContent = nextName;
      PersonalOS.components.toast.show('Profile preferences saved.', 'success');
    });

    // Theme Switcher
    container.querySelectorAll('[data-set-theme]').forEach((btn) => {
      btn.addEventListener('click', () => {
        PersonalOS.core.theme.apply(btn.dataset.setTheme);
        renderSettings(container);
      });
    });

    // Export JSON Backup
    container.querySelector('#btn-export-json').addEventListener('click', async () => {
      const dump = await db.exportAll();
      const blob = new Blob([JSON.stringify(dump, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `personal-os-backup-${PersonalOS.utils.date.getISODateToday()}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      PersonalOS.components.toast.show('Local database exported as JSON.', 'success');
    });

    // Restore / Import JSON Backup
    container.querySelector('#input-restore-json').addEventListener('change', (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const mode = container.querySelector('#restore-mode').value;
      const reader = new FileReader();
      reader.onload = async () => {
        try {
          const parsed = JSON.parse(String(reader.result || '{}'));
          const runRestore = async () => {
            const res = await db.importAll(parsed, { mode });
            PersonalOS.components.toast.show(
              `Backup restored (${mode}): ${res.importedCount} records imported, ${res.skippedCount} skipped.`,
              'success'
            );
            renderSettings(container);
          };
          if (mode === 'replace') {
            PersonalOS.components.modal.confirm({
              title: 'Replace All Local Data?',
              message: 'Replace mode clears your current local database before restoring the selected JSON backup.',
              confirmLabel: 'Replace & Restore',
              danger: true,
              onConfirm: runRestore
            });
          } else {
            await runRestore();
          }
        } catch (err) {
          PersonalOS.components.toast.show(`Restore failed: ${err.message}`, 'danger');
        }
      };
      reader.readAsText(file);
    });

    // Clear DB
    container.querySelector('#btn-clear-db').addEventListener('click', () => {
      PersonalOS.components.modal.confirm({
        title: 'Clear Local Database?',
        message: 'This removes all locally stored records across all 32 IndexedDB stores. Export a JSON backup first if you need to keep them.',
        confirmLabel: 'Clear All Records',
        danger: true,
        onConfirm: async () => {
          await db.clearAll();
          PersonalOS.components.toast.show('All local records cleared.', 'warning');
          renderSettings(container);
        }
      });
    });

    if (root.lucide) root.lucide.createIcons();
  }

  PersonalOS.modules.settings = { render: renderSettings };
})(typeof window !== 'undefined' ? window : globalThis);
