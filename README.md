# Personal OS

**One Dashboard. One Unified System. Complete Control.**

Personal OS is a modular, offline-first Personal Operating System built with HTML5, CSS3, Vanilla JavaScript (ES6+), IndexedDB, Chart.js, and Lucide Icons, designed for static deployment on Netlify with Google Apps Script + Google Sheets cloud sync planned in Milestone 5.

## Current Status: Milestone 1 Complete
- Complete responsive application shell with collapsible desktop sidebar and mobile slide-over drawer.
- Light and dark themes persisted via `localStorage`.
- Hash-based SPA router covering all 19 modules.
- IndexedDB foundation (`PersonalOS_DB` v1) with all 32 object stores (20 core + 12 English & IELTS), UUID v4 IDs, version counters, soft deletion, automatic `ActivityLogs`, `SyncQueue` tracking, and automatic in-memory fallback.
- Live Main Dashboard powered 100% by stored records (zero hardcoded fake metrics), plus Chart.js distribution chart, Universal Quick Capture, Global Search (`Ctrl/Cmd+K`), Keyboard Shortcuts (`?`), and Settings/JSON Backup.

## Local Run & Testing
- Open `index.html` via any local static server (or drag-and-drop the `personal-os/` folder directly to Netlify Drop).
- Run automated Milestone 1 unit tests with Node.js:
  ```bash
  node tests/milestone1.test.js
  ```
