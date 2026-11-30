# My Chores

A personal chore tracker: add tasks with a repeat period and the last done date. The app works
out the schedule. The **By date** tab shows the tasks for today or any selected date, and the
**Saved tasks** tab is where you add and manage them. The **Done** tab lists completed tasks and copies the
data for AI analysis. **Settings** has the theme, backups and
the build number.

## Upload to GitHub
Upload everything in this folder to the `main` branch, keeping the folder structure.
Make sure the hidden `.github` folder and `.gitignore` are included.

## Get the Android app
1. Open the **Actions** tab and wait for **Build Android APK** to finish.
2. Open the run and download **my-chores-apk** (a zip containing the APK).
3. Copy the APK to your phone and install it (allow installs from that source).

## Home screen widget
Add it from **Settings → Add widget**, or from your launcher's widget list. Use ◀ ▶ to change the
date and tap the date to return to today. Tap a chore to open the app.

## Signing key
Add the repository secret `DEBUG_KEYSTORE_BASE64` (the keystore file, base64 encoded) so every
build has the same signature. Without it a temporary cached key is used. Never commit the keystore.

## Google Drive backup
In Google Cloud, enable the Google Drive API and create an **Android** OAuth client with package
name `com.mychores.app` and the SHA-1 of the signing key. Add the scope
`https://www.googleapis.com/auth/drive.file`. No client ID or secret goes into the code.

The app saves to the **My Chores Backups** folder after changes (one file per day, newest 30 kept).
It backs up while open; if offline, it retries the next time you open it.

## Run locally
`npm install`, `npm test`, then open `www/index.html` in a browser.
