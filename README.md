# My Chores

A personal chore tracker: add tasks with a repeat period and the last done date. The app works
out the schedule. The **By date** tab shows the tasks for today or any selected date, and the
**Saved tasks** tab is where you add and manage them.

## Upload to GitHub
Upload everything in this folder to the `main` branch, keeping the folder structure.
Make sure the hidden `.github` folder and `.gitignore` are included.

## Get the Android app
1. Open the **Actions** tab and wait for **Build Android APK** to finish.
2. Open the run and download **my-chores-apk** (a zip containing the APK).
3. Copy the APK to your phone and install it (allow installs from that source).

## Updates and your data
- Tasks are stored only on your device. Use **Show backup** and save the text somewhere safe.
- This is a debug build for personal use. The signing key is cached by GitHub but the cache can
  expire; if an update refuses to install, back up, uninstall, install and restore.

## Run locally
`npm install`, `npm test`, then open `www/index.html` in a browser.
