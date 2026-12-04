/* Personal OS — Application Shell Bootstrap (v1.0.0 Complete) */
(function (root) {
  'use strict';

  const PersonalOS = (root.PersonalOS = root.PersonalOS || {});

  let clockTimer = null;

  function renderSidebarNav() {
    const navEl = document.getElementById('sidebar-nav');
    if (!navEl) return;
    const esc = PersonalOS.utils.escapeHtml;
    const currentMilestone = PersonalOS.CONFIG.MILESTONE || 6;

    navEl.innerHTML = PersonalOS.NAV_GROUPS.map(
      (group) => `
      <div class="nav-group">
        <div class="nav-group-label">${esc(group.label)}</div>
        ${group.items
          .map(
            (item) => `
            <button type="button" class="nav-item" data-route="${esc(item.id)}" title="${esc(item.label)}">
              <i data-lucide="${esc(item.icon)}"></i>
              <span class="nav-item-label">${esc(item.label)}</span>
              ${item.milestone > currentMilestone ? `<span class="nav-badge">M${item.milestone}</span>` : ''}
            </button>
          `
          )
          .join('')}
      </div>
    `
    ).join('');

    navEl.querySelectorAll('.nav-item').forEach((btn) => {
      btn.addEventListener('click', () => {
        PersonalOS.router.navigate(btn.dataset.route);
      });
    });

    if (root.lucide && typeof root.lucide.createIcons === 'function') {
      root.lucide.createIcons({ nodes: [navEl] });
    }
  }

  function updateThemeToggleIcon(theme) {
    const btn = document.getElementById('theme-toggle-btn');
    if (!btn) return;
    const iconName = theme === 'dark' ? 'sun' : 'moon';
    btn.innerHTML = `<i data-lucide="${iconName}"></i>`;
    btn.setAttribute('aria-label', theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
    if (root.lucide && typeof root.lucide.createIcons === 'function') {
      root.lucide.createIcons({ nodes: [btn] });
    }
  }

  function updateSyncPill(syncEvent = null) {
    const pill = document.getElementById('sync-status-pill');
    if (!pill) return;
    const online = typeof navigator === 'undefined' ? true : navigator.onLine;
    const label = pill.querySelector('.sync-text');
    if (!label) return;

    if (!online) {
      pill.classList.add('offline');
      label.textContent = 'Offline Mode';
      return;
    }
    pill.classList.remove('offline');
    if (syncEvent && syncEvent.state === 'syncing') {
      label.textContent = 'Syncing...';
    } else if (syncEvent && syncEvent.state === 'synced') {
      label.textContent = 'Cloud Synced';
    } else if (syncEvent && syncEvent.state === 'conflict') {
      pill.classList.add('offline');
      label.textContent = `Conflict (${syncEvent.conflicts || 1})`;
    } else {
      label.textContent = 'Local Ready';
    }
  }

  async function updateRemindersBadge() {
    const badge = document.getElementById('header-reminders-badge');
    if (!badge) return;
    try {
      const reminders = await PersonalOS.core.db.getAll('Reminders');
      const count = reminders.filter((r) => r.status === 'Active' || r.status === 'Snoozed').length;
      badge.textContent = count > 0 ? String(count) : '';
      badge.style.display = count > 0 ? 'inline-flex' : 'none';
    } catch (_) {}
  }

  function startClock() {
    const clockEl = document.getElementById('header-clock');
    if (!clockEl) return;
    if (clockTimer) clearInterval(clockTimer);
    const tick = () => {
      clockEl.textContent = `${PersonalOS.utils.date.formatClock()} BST`;
    };
    tick();
    clockTimer = setInterval(tick, 1000);
  }

  function bindGlobalEvents() {
    const shell = document.getElementById('app-shell');
    const cfg = PersonalOS.CONFIG;

    if (PersonalOS.utils.storage.get(cfg.STORAGE_KEYS.SIDEBAR_COLLAPSED, 'false') === 'true') {
      shell.classList.add('sidebar-collapsed');
    }

    document.getElementById('sidebar-collapse-btn')?.addEventListener('click', () => {
      const collapsed = shell.classList.toggle('sidebar-collapsed');
      PersonalOS.utils.storage.set(cfg.STORAGE_KEYS.SIDEBAR_COLLAPSED, String(collapsed));
    });

    document.getElementById('mobile-menu-btn')?.addEventListener('click', () => {
      shell.classList.toggle('mobile-sidebar-open');
    });

    document.getElementById('sidebar-backdrop')?.addEventListener('click', () => {
      shell.classList.remove('mobile-sidebar-open');
    });

    document.getElementById('header-search-btn')?.addEventListener('click', () => {
      PersonalOS.components.commandPalette.open();
    });

    document.getElementById('header-quick-capture-btn')?.addEventListener('click', () => {
      PersonalOS.components.quickCapture.open('task');
    });

    document.getElementById('header-reminders-btn')?.addEventListener('click', () => {
      PersonalOS.modules.reminders.openRemindersCenter();
    });

    document.getElementById('sync-status-pill')?.addEventListener('click', () => {
      PersonalOS.router.navigate('settings');
    });

    document.getElementById('theme-toggle-btn')?.addEventListener('click', () => {
      PersonalOS.core.theme.toggle();
    });

    document.getElementById('shortcuts-btn')?.addEventListener('click', () => {
      PersonalOS.components.shortcutsModal.open();
    });

    document.addEventListener('keydown', (e) => {
      const tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : '';
      const isTyping = tag === 'input' || tag === 'textarea' || tag === 'select';

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        PersonalOS.components.commandPalette.open();
        return;
      }

      if (e.altKey && !isTyping) {
        const key = e.key.toLowerCase();
        if (key === 'n') {
          e.preventDefault();
          PersonalOS.components.quickCapture.open('task');
        } else if (key === 'd') {
          e.preventDefault();
          PersonalOS.router.navigate('dashboard');
        } else if (key === 'e') {
          e.preventDefault();
          PersonalOS.router.navigate('english');
        } else if (key === 's') {
          e.preventDefault();
          PersonalOS.router.navigate('settings');
        } else if (key === 'b') {
          e.preventDefault();
          document.getElementById('sidebar-collapse-btn')?.click();
        } else if (key === 't') {
          e.preventDefault();
          PersonalOS.core.theme.toggle();
        }
      } else if (e.key === '?' && !isTyping) {
        e.preventDefault();
        PersonalOS.components.shortcutsModal.open();
      }
    });

    PersonalOS.core.events.on('db:change', () => {
      updateRemindersBadge();
      if (PersonalOS.router.currentRoute !== 'settings' && PersonalOS.router.currentRoute !== 'ai') {
        PersonalOS.router.render(PersonalOS.router.currentRoute);
      }
    });

    PersonalOS.core.events.on('sync:status', (evt) => {
      updateSyncPill(evt);
    });

    PersonalOS.core.events.on('theme:change', (theme) => {
      updateThemeToggleIcon(theme);
      if (PersonalOS.router.currentRoute === 'dashboard' || PersonalOS.router.currentRoute === 'analytics') {
        PersonalOS.router.render(PersonalOS.router.currentRoute);
      }
    });

    window.addEventListener('online', () => {
      updateSyncPill();
      const sCfg = PersonalOS.services && PersonalOS.services.sync && PersonalOS.services.sync.getConfig();
      if (sCfg && sCfg.endpointUrl && sCfg.hasToken) {
        PersonalOS.services.sync.syncNow().catch(() => {});
      }
    });
    window.addEventListener('offline', () => updateSyncPill());
  }

  async function initApp() {
    const initialTheme = PersonalOS.core.theme.get();
    PersonalOS.core.theme.apply(initialTheme);
    updateThemeToggleIcon(initialTheme);

    const profileName = PersonalOS.utils.storage.get(
      PersonalOS.CONFIG.STORAGE_KEYS.PROFILE_NAME,
      PersonalOS.CONFIG.DEFAULT_USER_NAME
    );
    const userNameEl = document.getElementById('sidebar-user-name');
    if (userNameEl) userNameEl.textContent = profileName;

    const versionEl = document.getElementById('sidebar-version-label');
    if (versionEl) {
      versionEl.textContent = `Personal OS • v${PersonalOS.CONFIG.VERSION}`;
    }

    renderSidebarNav();
    startClock();
    updateSyncPill();

    await PersonalOS.core.db.init();
    await updateRemindersBadge();

    // Register ALL 19 Personal OS Modules
    PersonalOS.router.register('dashboard', PersonalOS.modules.dashboard.render);
    PersonalOS.router.register('tasks', PersonalOS.modules.tasks.render);
    PersonalOS.router.register('projects', PersonalOS.modules.projects.render);
    PersonalOS.router.register('calendar', PersonalOS.modules.calendar.render);
    PersonalOS.router.register('goals', PersonalOS.modules.goals.render);
    PersonalOS.router.register('ideas', PersonalOS.modules.ideas.render);
    PersonalOS.router.register('learning', PersonalOS.modules.learning.render);
    PersonalOS.router.register('notes', PersonalOS.modules.notes.render);
    PersonalOS.router.register('english', PersonalOS.modules.englishLearning.render);
    PersonalOS.router.register('ielts', PersonalOS.modules.ielts.render);
    PersonalOS.router.register('events', PersonalOS.modules.events.render);
    PersonalOS.router.register('contacts', PersonalOS.modules.contacts.render);
    PersonalOS.router.register('habits', PersonalOS.modules.habits.render);
    PersonalOS.router.register('finance', PersonalOS.modules.finance.render);
    PersonalOS.router.register('documents', PersonalOS.modules.documents.render);
    PersonalOS.router.register('analytics', PersonalOS.modules.analytics.render);
    PersonalOS.router.register('ai', PersonalOS.modules.aiAssistant.render);
    PersonalOS.router.register('settings', PersonalOS.modules.settings.render);

    bindGlobalEvents();
    PersonalOS.router.start();

    if (
      typeof navigator !== 'undefined' &&
      'serviceWorker' in navigator &&
      (window.location.protocol === 'https:' || window.location.hostname === 'localhost')
    ) {
      navigator.serviceWorker.register('./service-worker.js').catch(() => {});
    }
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', initApp);
    } else {
      initApp();
    }
  }

  PersonalOS.init = initApp;
})(typeof window !== 'undefined' ? window : globalThis);
