# Session Keeper

A lightweight, high-performance Google Chrome extension (Manifest V3) designed to automatically reload specific browser tabs at fixed intervals to keep web sessions alive and prevent sudden logouts.

## 🚀 Features

- **On-the-Fly Tracking**: Add your currently active tab to the auto-reload list with a single click.
- **Resource Optimized**: Banish CPU spikes. It updates the UI using a lightweight text countdown without repetitive, heavy Chrome API or DOM rerendering.
- **Background Persistence**: Powered by Chrome Service Workers and Alarms. It works silently in the background even when the popup window is closed.
- **Live Logs**: Real-time console activity logging (tab added, tab reloaded, tab closed) directly in the background worker console.
- **Self-Cleaning**: Automatically removes tabs from tracking if you close them manually inside Chrome.

## 📁 Project Structure

Create a single folder on your machine and place the following 4 files inside it:
- `manifest.json` — Extension configuration, metadata, and permissions.
- `background.js` — The Event-driven Service Worker handling timers, reloads, and logging.
- `popup.html` — The minimalist, clean user interface.
- `popup.js` — The UI controller handling clicks, list rendering, and local countdowns.

## 🛠️ Installation Guide

Follow these steps to run the extension locally in developer mode:

1. **Download/Create files**: Copy the extension source files into a dedicated folder (e.g., `session-keeper-extension`).
2. **Open Extensions Page**: Open Google Chrome and navigate to `chrome://extensions/`.
3. **Enable Developer Mode**: Toggle the **Developer mode** switch in the top-right corner of the page.
4. **Load the Extension**: Click the **Load unpacked** button in the top-left corner.
5. **Select Folder**: Choose the folder containing your extension files. 

*The extension icon will now appear in your toolbar (click the puzzle piece icon to pin it).*

## ⚙️ Configuration

By default, the extension reloads tracked tabs every **5 minutes**. You can easily customize this interval to fit your needs:

1. Open the `popup.js` file in any text editor.
2. Locate the very first line of the file:
   ```javascript
   const INTERVAL_MINUTES = 5;
   ```
3. Change the number `5` to your preferred interval in minutes (e.g., `2` for two minutes, or `10` for ten minutes).
4. Save the file.
5. Go to `chrome://extensions/` and click the **Reload (circular arrow)** icon on the **Session Keeper** card to apply your changes instantly.

> ⚠️ **Note on minimum intervals:** Chrome's `alarms` API restricts alarms to a minimum of **1 minute** in production extensions to preserve battery and performance. For development/testing purposes, you can use shorter sub-minute intervals only if the extension is loaded unpackaged and you handle alarms via temporary timeouts, though 1 minute remains the standard Chrome API baseline.

## 📖 How to Use

1. Navigate to any website where you want to keep your session alive.
2. Click the **Session Keeper** extension icon in your toolbar.
3. Click **➕ Add current tab**.
4. The tab will instantly appear in your active list with a live countdown timer ticking down to the next automatic refresh.
5. To stop auto-reloading a specific tab, simply click the **✖** button next to it.

## 📋 Monitoring Logs

To see the extension logic in action (tab additions, errors, and successful reloads):
1. Go to `chrome://extensions/`.
2. Locate the **Session Keeper** card.
3. Next to **Inspect views**, click the **service worker** link.
4. Go to the **Console** tab in the Developer Tools window that opens.

### Example Console Outputs:
- `[12:00:00] 🚀 Extension initialized. Restoring timers...`
- `[12:01:15] ➕ Tab added to tracking:`
  `   📌 Title: "Dashboard - Main"`
  `   🌐 URL: https://example.com`
  `   🆔 ID: 1045239`
- `[12:06:15] 🔄 Tab successfully reloaded:`
  `   📌 Title: "Dashboard - Main"`
  `   🌐 URL: https://example.com`
