/* Personal OS — Sound Chime, Mobile/Desktop Alerts & Reminder Auto-Sync (Asia/Dhaka) */
(function (root) {
  'use strict';

  const PersonalOS = (root.PersonalOS = root.PersonalOS || {});
  PersonalOS.services = PersonalOS.services || {};

  const NOTIFIED_KEY = 'personal_os_notified_reminders';
  let watcherTimer = null;

  function playChime() {
    try {
      const AudioCtx = root.AudioContext || root.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const notes = [880, 1174.66];
      notes.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = freq;
        const start = ctx.currentTime + i * 0.16;
        gain.gain.setValueAtTime(0.001, start);
        gain.gain.exponentialRampToValueAtTime(0.18, start + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.35);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + 0.36);
      });
    } catch (_) {}
  }

  function showSystemNotification(reminder) {
    if (!('Notification' in root) || root.Notification.permission !== 'granted') return;
    const title = 'Personal OS Reminder';
    const options = {
      body: `${reminder.title}${reminder.notes ? ' — ' + reminder.notes : ''}`,
      tag: reminder.id,
      renotify: true
    };
    if (typeof navigator !== 'undefined' && navigator.serviceWorker && navigator.serviceWorker.ready) {
      navigator.serviceWorker.ready
        .then((reg) => reg.showNotification(title, options))
        .catch(() => {
          try { new root.Notification(title, options); } catch (_) {}
        });
    } else {
      try { new root.Notification(title, options); } catch (_) {}
    }
  }

  function getNotifiedSet() {
    try {
      const raw = PersonalOS.utils.storage.get(NOTIFIED_KEY, '[]');
      return new Set(JSON.parse(raw));
    } catch (_) {
      return new Set();
    }
  }

  function saveNotifiedSet(set) {
    PersonalOS.utils.storage.set(NOTIFIED_KEY, JSON.stringify(Array.from(set).slice(-200)));
  }

  function getDhakaNowParts() {
    const tz = PersonalOS.utils.date.getActiveTimezone();
    const date = PersonalOS.utils.date.getISODateToday(tz);
    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone: tz,
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23'
    }).formatToParts(new Date());
    const h = parts.find((p) => p.type === 'hour')?.value || '00';
    const m = parts.find((p) => p.type === 'minute')?.value || '00';
    return { date, time: `${h}:${m}` };
  }

  async function checkDueReminders() {
    if (!PersonalOS.core || !PersonalOS.core.db) return;
    const reminders = await PersonalOS.core.db.getAll('Reminders');
    const now = getDhakaNowParts();
    const notified = getNotifiedSet();
    let changed = false;

    for (const r of reminders) {
      if (r.status !== 'Active' && r.status !== 'Snoozed') continue;
      const key = `${r.id}:${r.remindAt}:${r.remindTime || ''}`;
      if (notified.has(key)) continue;

      const rTime = r.remindTime || '09:00';
      const isDue = r.remindAt && (r.remindAt < now.date || (r.remindAt === now.date && rTime <= now.time));
      if (!isDue) continue;

      notified.add(key);
      changed = true;

      playChime();
      if (PersonalOS.components && PersonalOS.components.toast) {
        PersonalOS.components.toast.show(`Reminder Due: ${r.title}`, 'warning', 8000);
      }
      showSystemNotification(r);
    }

    if (changed) saveNotifiedSet(notified);
  }

  function startWatcher() {
    if ('Notification' in root && root.Notification.permission === 'default') {
      document.addEventListener(
        'click',
        () => { root.Notification.requestPermission().catch(() => {}); },
        { once: true }
      );
    }

    if (PersonalOS.core && PersonalOS.core.events) {
      PersonalOS.core.events.on('db:change', (evt) => {
        if (evt && evt.storeName === 'Reminders') {
          checkDueReminders();
          const syncSvc = PersonalOS.services && PersonalOS.services.sync;
          if (syncSvc) {
            const cfg = syncSvc.getConfig();
            if (cfg.endpointUrl && cfg.hasToken) {
              syncSvc.syncNow().catch(() => {});
            }
          }
        }
      });
    }

    if (watcherTimer) clearInterval(watcherTimer);
    setTimeout(checkDueReminders, 1500);
    watcherTimer = setInterval(checkDueReminders, 30000);
  }

  if (typeof document !== 'undefined') {
    document.addEventListener('DOMContentLoaded', startWatcher);
  }

  PersonalOS.services.notifications = {
    playChime,
    checkDueReminders,
    startWatcher
  };
})(typeof window !== 'undefined' ? window : globalThis);