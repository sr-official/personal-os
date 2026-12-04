/* Personal OS — Offline-First Static Shell Service Worker (v1.0.0 Complete) */
const CACHE_NAME = 'personal-os-shell-v11';
const SHELL_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './css/reset.css',
  './css/variables.css',
  './css/themes.css',
  './css/typography.css',
  './css/layout.css',
  './css/components.css',
  './css/dashboard.css',
  './css/modules.css',
  './css/english-learning.css',
  './css/responsive.css',
  './js/config.js',
  './js/utils/uuid.js',
  './js/utils/sanitize.js',
  './js/utils/storage.js',
  './js/utils/date.js',
  './js/core/event-bus.js',
  './js/core/schema.js',
  './js/core/db.js',
  './js/core/theme.js',
  './js/services/sync-service.js',
  './js/services/notification-service.js',
  './js/services/automation-engine.js',
  './js/ai/ai-provider.js',
  './js/components/toast.js',
  './js/components/modal.js',
  './js/components/quick-capture.js',
  './js/components/command-palette.js',
  './js/components/shortcuts-modal.js',
  './js/router.js',
  './js/modules/dashboard.js',
  './js/modules/tasks.js',
  './js/modules/projects.js',
  './js/modules/calendar.js',
  './js/modules/goals.js',
  './js/modules/ideas.js',
  './js/modules/reminders.js',
  './js/modules/vocabulary.js',
  './js/modules/grammar.js',
  './js/modules/speaking.js',
  './js/modules/listening.js',
  './js/modules/reading.js',
  './js/modules/writing.js',
  './js/modules/pronunciation.js',
  './js/modules/english-learning.js',
  './js/modules/ielts.js',
  './js/modules/learning.js',
  './js/modules/notes.js',
  './js/modules/events.js',
  './js/modules/contacts.js',
  './js/modules/habits.js',
  './js/modules/finance.js',
  './js/modules/documents.js',
  './js/modules/analytics.js',
  './js/modules/ai-assistant.js',
  './js/modules/settings.js',
  './js/modules/module-shell.js',
  './js/app.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(SHELL_ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  event.respondWith(
    caches.match(event.request).then((cached) => cached || fetch(event.request))
  );
});