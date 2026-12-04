# Personal OS — Security & Privacy Review (v1.0.0)

1. **XSS Protection:** All user-supplied strings rendered into HTML pass through `PersonalOS.utils.escapeHtml()` (`&`, `<`, `>`, `"`, `'`, `/`), and external links are validated via `PersonalOS.utils.isValidUrl()` (strictly `http:` / `https:`; blocks `javascript:` and `data:` URIs).
2. **Zero Hardcoded Secrets:** No API keys, tokens, or Spreadsheet IDs exist in frontend JavaScript. Cloud sync tokens (`PERSONAL_OS_API_TOKEN`) live strictly in Google Apps Script `PropertiesService` on the server and in volatile JS memory during a browser session.
3. **Backend Authentication & Validation:** `backend/apps-script/Auth.gs` uses constant-time token comparison and validates store names, UUIDs, and numeric versions before writing to any of the 32 Google Sheets worksheets.
4. **Sync Endpoint Restriction:** `js/services/sync-service.js` only permits `https://script.google.com` or `https://script.googleusercontent.com` endpoints.
5. **Data Integrity & Soft Deletion:** Every record includes UUID v4 `id`, `createdAt`, `updatedAt`, incrementing `version`, `deleted`, and `deletedAt`, plus optimistic conflict detection and JSON Backup/Restore (`Merge` or `Replace`).
6. **Human-in-the-Loop AI & Automations:** Neither the AI Assistant nor the Automation Engine ever mutates or deletes records autonomously; every proposed automation requires explicit user click approval and writes an audit entry to `ActivityLogs`.
7. **HTTP Security Headers:** `netlify.toml` enforces `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, and restrictive `Permissions-Policy`.
