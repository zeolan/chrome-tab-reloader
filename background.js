const INTERVAL_MINUTES = 5;
// Слушаем срабатывание будильников
chrome.alarms.onAlarm.addListener(async (alarm) => {
  const tabId = parseInt(alarm.name);
  if (isNaN(tabId)) return;

  try {
    // Получаем данные вкладки перед перезагрузкой, чтобы узнать её заголовок и URL
    const tab = await chrome.tabs.get(tabId);
    
    // Форматируем текущее время для лога в локальном формате (ЧЧ:ММ:СС)
    const currentTime = new Date().toLocaleTimeString();

    // Перезагружаем вкладку
    chrome.tabs.reload(tabId, { bypassCache: false }, () => {
      if (chrome.runtime.lastError) {
        console.warn(`[${currentTime}] Failed to reload tab ID ${tabId}. It might have been closed.`);
        cleanUpTab(tabId);
      } else {
        // Успешный лог в консоль фонового скрипта
        console.log(`[${currentTime}] Tab successfully reloaded:\n   Title: "${tab.title}"\n   URL: ${tab.url}`);
      }
    });

  } catch (error) {
    const currentTime = new Date().toLocaleTimeString();
    console.error(`[${currentTime}] Error finding tab ID ${tabId}:`, error);
    cleanUpTab(tabId);
  }
});

// Слушаем удаление вкладок пользователем вручную в Chrome
chrome.tabs.onRemoved.addListener((tabId) => {
  const currentTime = new Date().toLocaleTimeString();
  console.log(`[${currentTime}] Tab ID ${tabId} closed by user. Removing from tracking.`);
  cleanUpTab(tabId);
});

// Переинициализация при обновлении расширения
chrome.runtime.onInstalled.addListener(async (details) => {
  if (details.reason === "update" || details.reason === "install") {
    console.log("Extension initialized. Restoring timers...");
    
    chrome.storage.local.get({ trackedTabs: [] }, async (data) => {
      await chrome.alarms.clearAll();
      for (const tabId of data.trackedTabs) {
        try {
          await chrome.tabs.get(tabId);
          chrome.alarms.create(tabId.toString(), { periodInMinutes: INTERVAL_MINUTES });
        } catch (e) {
          cleanUpTab(tabId);
        }
      }
    });
  }
});

// Listen for messages from the popup script
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === "logTabAdded") {
    const currentTime = new Date().toLocaleTimeString();
    console.log(`[${currentTime}] Tab added to tracking:\n   Title: "${message.tabTitle}"\n   🌐 URL: ${message.tabUrl}\n   🆔 ID: ${message.tabId}`);
  }
});

// Вспомогательная функция для очистки данных
function cleanUpTab(tabId) {
  chrome.alarms.clear(tabId.toString());
  chrome.storage.local.get({ trackedTabs: [] }, (data) => {
    const updated = data.trackedTabs.filter(id => id !== tabId);
    chrome.storage.local.set({ trackedTabs: updated });
  });
}
