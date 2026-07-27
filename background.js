let tabUrlMap = {};

// On startup/install, load existing data first to sync the global map variable
chrome.storage.local.get({ trackedData: {} }, (data) => {
  tabUrlMap = data.trackedData;
  updateBadge();
});

function saveToStorage() {
  chrome.storage.local.set({ trackedData: tabUrlMap });
  updateBadge();
}

function updateBadge() {
  const count = Object.keys(tabUrlMap).length;
  if (count > 0) {
    chrome.action.setBadgeText({ text: count.toString() });
    chrome.action.setBadgeBackgroundColor({ color: "#4688F1" });
  } else {
    chrome.action.setBadgeText({ text: "" });
  }
}

async function clearAllTabs() {
  await chrome.alarms.clearAll();
  tabUrlMap = {};
  saveToStorage();
  console.log(`[${new Date().toLocaleTimeString()}] 🧹 All tracked tabs have been cleared.`);
}

function cleanUpTab(tabId) {
  chrome.alarms.clear(tabId.toString());
  delete tabUrlMap[tabId];
  saveToStorage();
}

// Unified message routing
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  const currentTime = new Date().toLocaleTimeString();
  
  if (message.action === "logTabAdded") {
    console.log(`[${currentTime}] ➕ Tab added to tracking:\n   📌 Title: "${message.tabTitle}"\n   🌐 URL: ${message.tabUrl}\n   ⏱️ Interval: ${message.interval} min\n   🆔 ID: ${message.tabId}`);
    tabUrlMap[message.tabId] = { url: message.tabUrl, interval: message.interval };
    saveToStorage();
    sendResponse({ status: "success" });
  } 
  else if (message.action === "clearAllTabs") {
    clearAllTabs().then(() => sendResponse({ status: "cleared" }));
    return true; // Keep channel open for async response
  } 
  else if (message.action === "removeSingleTab") {
    cleanUpTab(message.tabId);
    sendResponse({ status: "removed" });
  }
});

// Listen for alarm triggers to reload tabs
chrome.alarms.onAlarm.addListener(async (alarm) => {
  const tabId = parseInt(alarm.name);
  if (isNaN(tabId)) return;

  try {
    const tab = await chrome.tabs.get(tabId);
    chrome.tabs.reload(tabId, { bypassCache: false }, () => {
      if (chrome.runtime.lastError) {
        cleanUpTab(tabId);
      } else {
        console.log(`[${new Date().toLocaleTimeString()}] 🔄 Tab successfully reloaded: "${tab.title}"`);
      }
    });
  } catch (error) {
    cleanUpTab(tabId);
  }
});

// Clean up if user closes the tab manually
chrome.tabs.onRemoved.addListener((tabId) => {
  if (tabUrlMap[tabId]) {
    cleanUpTab(tabId);
  }
});

// Restore tabs when browser restarts or extension updates
chrome.runtime.onInstalled.addListener(async () => { await restoreTrackedTabs(); });
chrome.runtime.onStartup.addListener(async () => { await restoreTrackedTabs(); });

async function restoreTrackedTabs() {
  await chrome.alarms.clearAll();
  
  chrome.storage.local.get({ trackedData: {} }, async (data) => {
    tabUrlMap = {};
    const previousEntries = Object.values(data.trackedData);

    for (const item of previousEntries) {
      if (!item || !item.url) continue;
      try {
        const newTab = await chrome.tabs.create({ url: item.url, active: false });
        tabUrlMap[newTab.id] = { url: item.url, interval: item.interval || 5 };
        chrome.alarms.create(newTab.id.toString(), { periodInMinutes: tabUrlMap[newTab.id].interval });
      } catch (e) {
        console.error("❌ Failed to restore URL:", item.url, e);
      }
    }
    saveToStorage();
  });
}
