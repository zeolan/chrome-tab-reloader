// Function to update the extension icon badge counter directly from Storage
function updateBadge() {
  chrome.storage.local.get({ trackedData: {} }, (data) => {
    const count = Object.keys(data.trackedData).length;
    if (count > 0) {
      chrome.action.setBadgeText({ text: count.toString() });
      chrome.action.setBadgeBackgroundColor({ color: "#4688F1" }); // Professional Blue color
    } else {
      chrome.action.setBadgeText({ text: "" }); // Clear badge if no active tabs
    }
  });
}

// Automatically sync badge whenever storage updates (fixes Service Worker wake-up bugs)
chrome.storage.onChanged.addListener((changes, namespace) => {
  if (namespace === "local" && changes.trackedData) {
    updateBadge();
  }
});

// Helper to save current state to storage
function saveToStorage(tabUrlMap) {
  chrome.storage.local.set({ trackedData: tabUrlMap });
}

// Global clear function
async function clearAllTabs() {
  await chrome.alarms.clearAll();
  saveToStorage({});
  console.log(`[${new Date().toLocaleTimeString()}] 🧹 All tracked tabs have been cleared.`);
}

// Remove single tab function
function cleanUpTab(tabId, dataMap) {
  chrome.alarms.clear(tabId.toString());
  delete dataMap[tabId];
  saveToStorage(dataMap);
}

// Unified message routing
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  const currentTime = new Date().toLocaleTimeString();
  
  chrome.storage.local.get({ trackedData: {} }, (data) => {
    let tabUrlMap = data.trackedData;

    if (message.action === "logTabAdded") {
      console.log(`[${currentTime}] ➕ Tab added to tracking:\n   📌 Title: "${message.tabTitle}"\n   🌐 URL: ${message.tabUrl}\n   ⏱️ Interval: ${message.interval} min\n   🆔 ID: ${message.tabId}`);
      tabUrlMap[message.tabId] = { url: message.tabUrl, interval: message.interval };
      saveToStorage(tabUrlMap);
      sendResponse({ status: "success" });
    }
    else if (message.action === "clearAllTabs") {
      clearAllTabs().then(() => sendResponse({ status: "cleared" }));
    }
    else if (message.action === "removeSingleTab") {
      cleanUpTab(message.tabId, tabUrlMap);
      sendResponse({ status: "removed" });
    }
  });

  return true; // Keeps messaging channel open for async operations
});

// Listen for alarm triggers to reload tabs
chrome.alarms.onAlarm.addListener(async (alarm) => {
  const tabId = parseInt(alarm.name);
  if (isNaN(tabId)) return;

  try {
    const tab = await chrome.tabs.get(tabId);
    chrome.tabs.reload(tabId, { bypassCache: false }, () => {
      if (chrome.runtime.lastError) {
        chrome.storage.local.get({ trackedData: {} }, (data) => cleanUpTab(tabId, data.trackedData));
      } else {
        console.log(`[${new Date().toLocaleTimeString()}] 🔄 Tab successfully reloaded: "${tab.title}"`);
      }
    });
  } catch (error) {
    chrome.storage.local.get({ trackedData: {} }, (data) => cleanUpTab(tabId, data.trackedData));
  }
});

// Clean up if user closes the tab manually
chrome.tabs.onRemoved.addListener((tabId) => {
  chrome.storage.local.get({ trackedData: {} }, (data) => {
    if (data.trackedData[tabId]) {
      cleanUpTab(tabId, data.trackedData);
    }
  });
});

// Restore tabs when browser restarts or extension updates
chrome.runtime.onInstalled.addListener(async () => { await restoreTrackedTabs(); });
chrome.runtime.onStartup.addListener(async () => { await restoreTrackedTabs(); });

async function restoreTrackedTabs() {
  await chrome.alarms.clearAll();
  
  chrome.storage.local.get({ trackedData: {} }, async (data) => {
    let freshTabUrlMap = {};
    const previousEntries = Object.values(data.trackedData);

    for (const item of previousEntries) {
      if (!item || !item.url) continue;
      try {
        const newTab = await chrome.tabs.create({ url: item.url, active: false });
        freshTabUrlMap[newTab.id] = { url: item.url, interval: item.interval || 5 };
        chrome.alarms.create(newTab.id.toString(), { periodInMinutes: freshTabUrlMap[newTab.id].interval });
      } catch (e) {
        console.error("❌ Failed to restore URL:", item.url, e);
      }
    }
    saveToStorage(freshTabUrlMap);
  });
}

// Initial badge update on background service worker boot up
updateBadge();
