# Personal OS — Google Sheets & Apps Script Deployment Guide

Follow these steps to connect your Netlify-hosted Personal OS to your private Google Sheet:

1. **Create a Private Google Sheet**
   - Create a new Google Sheet named `Personal OS Database` in your Google Drive.
   - Copy its Spreadsheet ID from the URL (`https://docs.google.com/spreadsheets/d/<SPREADSHEET_ID>/edit`).

2. **Add the Apps Script Files**
   - In the Google Sheet, open **Extensions → Apps Script**.
   - Create four script files and paste the contents from `backend/apps-script/`:
     - `Schema.gs`
     - `Auth.gs`
     - `SyncService.gs`
     - `Code.gs`

3. **Configure Secrets Safely (Never in Frontend Code)**
   - In Apps Script, open **Project Settings → Script Properties** and add:
     - `PERSONAL_OS_SPREADSHEET_ID`: `<your Spreadsheet ID>`
     - `PERSONAL_OS_API_TOKEN`: `<a strong random 32+ character token>`

4. **Initialize All 32 Worksheets**
   - In Apps Script Editor, select `setupWorkbook` and click **Run** (approve Google Sheets permission once). All 32 worksheets will be created with frozen headers.

5. **Deploy as Web App**
   - Click **Deploy → New deployment → Web app**.
   - Set **Execute as:** `Me` and **Who has access:** `Anyone` (protected by your `PERSONAL_OS_API_TOKEN` in every POST request).
   - Copy the deployed `https://script.google.com/macros/s/.../exec` URL.

6. **Connect in Personal OS**
   - Open **Settings & Data → Google Sheets Cloud Sync**, paste your Web App URL and token, click **Test Connection**, and click **Sync Now**.
