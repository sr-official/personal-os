/* Personal OS — Date & Timezone Utilities (Default: Asia/Dhaka) */
(function (root) {
  'use strict';

  const PersonalOS = (root.PersonalOS = root.PersonalOS || {});
  PersonalOS.utils = PersonalOS.utils || {};

  function getActiveTimezone() {
    if (PersonalOS.utils.storage) {
      return PersonalOS.utils.storage.get(
        PersonalOS.CONFIG ? PersonalOS.CONFIG.STORAGE_KEYS.TIMEZONE : 'personal_os_timezone',
        'Asia/Dhaka'
      );
    }
    return 'Asia/Dhaka';
  }

  function formatDateTime(dateInput = new Date(), timezone = getActiveTimezone()) {
    const date = dateInput instanceof Date ? dateInput : new Date(dateInput);
    if (Number.isNaN(date.getTime())) return 'Invalid date';
    try {
      return new Intl.DateTimeFormat('en-US', {
        timeZone: timezone,
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
      }).format(date);
    } catch (_) {
      return date.toLocaleString();
    }
  }

  function formatClock(dateInput = new Date(), timezone = getActiveTimezone()) {
    const date = dateInput instanceof Date ? dateInput : new Date(dateInput);
    try {
      return new Intl.DateTimeFormat('en-US', {
        timeZone: timezone,
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: true
      }).format(date);
    } catch (_) {
      return date.toLocaleTimeString();
    }
  }

  function formatShortDate(dateInput, timezone = getActiveTimezone()) {
    if (!dateInput) return '—';
    const date = dateInput instanceof Date ? dateInput : new Date(dateInput);
    if (Number.isNaN(date.getTime())) return '—';
    try {
      return new Intl.DateTimeFormat('en-US', {
        timeZone: timezone,
        month: 'short',
        day: 'numeric',
        year: 'numeric'
      }).format(date);
    } catch (_) {
      return date.toLocaleDateString();
    }
  }

  function getGreeting(dateInput = new Date(), timezone = getActiveTimezone()) {
    const date = dateInput instanceof Date ? dateInput : new Date(dateInput);
    let hour = date.getHours();
    try {
      const parts = new Intl.DateTimeFormat('en-US', {
        timeZone: timezone,
        hour: 'numeric',
        hour12: false
      }).formatToParts(date);
      const hourPart = parts.find((p) => p.type === 'hour');
      if (hourPart) hour = parseInt(hourPart.value, 10) % 24;
    } catch (_) {
      // fallback to local hour
    }
    if (hour >= 5 && hour < 12) return 'Good morning';
    if (hour >= 12 && hour < 17) return 'Good afternoon';
    if (hour >= 17 && hour < 22) return 'Good evening';
    return 'Working late';
  }

  function isOverdue(dueDateStr) {
    if (!dueDateStr) return false;
    const due = new Date(dueDateStr);
    if (Number.isNaN(due.getTime())) return false;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return due < today;
  }

  function getISODateToday(timezone = getActiveTimezone()) {
    try {
      const parts = new Intl.DateTimeFormat('en-CA', {
        timeZone: timezone,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'
      }).formatToParts(new Date());
      const y = parts.find((p) => p.type === 'year').value;
      const m = parts.find((p) => p.type === 'month').value;
      const d = parts.find((p) => p.type === 'day').value;
      return `${y}-${m}-${d}`;
    } catch (_) {
      return new Date().toISOString().slice(0, 10);
    }
  }

  PersonalOS.utils.date = {
    getActiveTimezone,
    formatDateTime,
    formatClock,
    formatShortDate,
    getGreeting,
    isOverdue,
    getISODateToday
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = PersonalOS.utils.date;
  }
})(typeof window !== 'undefined' ? window : globalThis);
