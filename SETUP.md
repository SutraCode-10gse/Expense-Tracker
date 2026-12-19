# Daily ₹ Tracker — Simple Setup Guide

This app has no complicated install or server fees. It runs as plain HTML/CSS/JS files and optionally saves straight into your own **Google Sheet**.

## 1. Try it right now on your computer
Double-click `index.html` to open it in Chrome or Edge.
(Or resize the browser window narrow to preview the mobile screen.)

## 2. Connect your Google Sheet (free, ~3 minutes)
1. Go to Google Sheets and create a new blank sheet named **Expense Tracker**.
2. Click **Extensions → Apps Script**.
3. Delete whatever starter code is in the editor.
4. Open `google-apps-script.gs`, copy all of it, paste it into Apps Script, and press **Save**.
5. Click **Deploy → New deployment**.
6. Next to "Select type", click the gear icon and choose **Web app**.
7. Set:
   - **Execute as:** `Me`
   - **Who has access:** `Anyone`
8. Click **Deploy** (click **Authorize access** → choose your Google account → click **Advanced → Go to ... (unsafe)** if Google asks — this is just your own script).
9. Copy the **Web app URL** (it ends with `/exec`).
10. Open the app → **Google Sheet** tab (desktop) or **Sheet** tab (mobile) → paste the URL → click **Save & Connect**.

Every expense you add on phone or desktop now appends as a row inside the `Expense Tracker` tab of your Google Sheet:
`ID | Date | Time | Category | Details | Amount`

## 3. Use it on your phone while traveling
To open it from your phone like an app (even offline):
1. Host this folder for free using **Netlify Drop** (`https://app.netlify.com/drop` — just drag and drop the `daily-rupee-tracker` folder) or **GitHub Pages**.
2. Open the HTTPS link it gives you on your phone browser.
3. Paste the same Google Apps Script Web App URL in the **Sheet** tab once.
4. Tap the browser menu:
   - **Android (Chrome):** `⋮` → **Add to Home screen** / **Install app**
   - **iPhone (Safari):** Share icon → **Add to Home Screen**

It now launches from your phone home screen as **RupeeTracker**, opens immediately even without internet, saves locally when offline, and syncs pending entries automatically once you are back online.
