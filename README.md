# Session Keeper

A lightweight, high-performance Google Chrome extension (Manifest V3) designed to automatically reload specific browser tabs at fixed intervals to keep web sessions alive and prevent sudden logouts.

## 🚀 Features

- **On-the-Fly Tracking**: Add your currently active tab to the auto-reload list with a single click.
- **Dynamic Individual Intervals**: Choose a specific reload time (1, 2, 5, 10, or 30 minutes) for each tab independently using a dropdown menu.
- **Resource Optimized**: Banish CPU spikes. It updates the UI using a lightweight text countdown without repetitive, heavy Chrome API calls or complete DOM rerendering.
- **Background Persistence**: Powered by Chrome Service Workers and Alarms. It works silently in the background even when the popup window is closed.
- **Browser Restart Protection**: Automatically restores and continues tracking your saved URLs with their assigned custom intervals even after Google Chrome is completely closed and restarted.
- **Live Badge Counter**: Dynamically displays the total number of active, tracked tabs right on the extension icon in the Chrome toolbar.
- **Bulk Cleanup (Clear All)**: Clear all active counters and stop tracking all tabs simultaneously with a single click.
- **Live Logs**: Real-time console activity logging (including chosen interval lengths upon addition, reloads, and manual closures) directly in the background worker console.
- **Self-Cleaning**: Automatically removes tabs from tracking if you close them manually inside Chrome.

## 📁 Project Structure

Create a single folder on your machine and place the following 4 files inside it:
- `manifest.json` — Extension configuration, metadata, and permissions.
- `background.js` — The Event-driven Service Worker handling timers, reloads, multi-interval persistence, and badges.
- `popup.html` — The minimalist, clean user interface featuring the interval dropdown and control buttons.
- `popup.js` — The UI controller handling clicks, custom interval collection, list rendering, and local countdowns.

## 🛠️ Installation Guide

Follow these steps to run the extension locally in developer mode:

1. **Download/Create files**: Copy the extension source files into a dedicated folder (e.g., `session-keeper-extension`).
2. **Open Extensions Page**: Open Google Chrome and navigate to `chrome://extensions/`.
3. **Enable Developer Mode**: Toggle the **Developer mode** switch in the top-right corner of the page.
4. **Load the Extension**: Click the **Load unpacked** button in the top-left corner.
5. **Select Folder**: Choose the folder containing your extension files. 

*The extension icon will now appear in your toolbar (click the puzzle piece icon to pin it).*

## ⚙️ Configuration

No code editing is required to change the timing intervals! You can manage them directly inside the interface:
- Use the built-in dropdown menu to select intervals: **1 min, 2 min, 5 min (default), 10 min, or 30 min**.
- If you need to add custom options to the dropdown list, simply open `popup.html` in a text editor and insert a new `<option>` tag inside the `<select id="intervalSelect">` block, like so:
  ```html
  <option value="15">15 min</option>
  ```

> ⚠️ **Note on minimum intervals:** Chrome's `alarms` API restricts alarms to a minimum of **1 minute** in production extensions to preserve battery and performance. 1 minute remains the standard Chrome API baseline.

## 📖 How to Use

1. Navigate to any website where you want to keep your session alive.
2. Click the **Session Keeper** extension icon in your toolbar.
3. Select your desired refresh time from the dropdown list (e.g., `10 min`).
4. Click the green **➕ Add Tab** button.
   - The tab will instantly appear in the active list below. 
   - The list entry will display the tab title followed by its custom interval setting (e.g., `My Dashboard... (10m)`), along with a live countdown timer ticking down to the next automatic refresh.
   - A blue number badge will appear over the extension icon indicating the total number of tabs currently watched.
5. To stop auto-reloading a specific tab, click the **✖** button next to it.
6. To wipe the entire tracking list and stop all timers at once, click the red **🧹 Clear All** button.

## 📋 Monitoring Logs

To see the extension logic in action (tab additions with interval specs, bulk clears, and successful reloads):
1. Go to `chrome://extensions/`.
2. Locate the **Session Keeper** card.
3. Next to **Inspect views**, click the **service worker** link.
4. Go to the **Console** tab in the Developer Tools window that opens.

### Example Console Outputs:
- `[12:00:00] 🚀 Browser started or extension reloaded. Restoring sessions...`
- `[12:01:15] ➕ Tab added to tracking:`
  `   📌 Title: "Dashboard - Main"`
  `   🌐 URL: https://example.com`
  `   ⏱️ Interval: 10 min`
  `   🆔 ID: 1045239`
- `[12:11:15] 🔄 Tab successfully reloaded:`
  `   📌 Title: "Dashboard - Main"`
  `   🌐 URL: https://example.com`
- `[12:15:30] 🧹 All tracked tabs have been cleared.`
