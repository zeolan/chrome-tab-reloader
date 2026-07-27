// Слушаем срабатывание будильников
chrome.alarms.onAlarm.addListener((alarm) => {
  // Имя будильника совпадает с ID вкладки
  const tabId = parseInt(alarm.name);
  if (!isNaN(tabId)) {
    chrome.tabs.reload(tabId, { bypassCache: false }, () => {
      // Если вкладка закрыта, удаляем её из отслеживания
      if (chrome.runtime.lastError) {
        chrome.alarms.clear(alarm.name);
        removeFromStorage(tabId);
      }
    });
  }
});

// Слушаем удаление вкладок пользователем, чтобы не перезагружать несуществующие
chrome.tabs.onRemoved.addListener((tabId) => {
  chrome.alarms.clear(tabId.toString());
  removeFromStorage(tabId);
});

function removeFromStorage(tabId) {
  chrome.storage.local.get({ trackedTabs: [] }, (data) => {
    const updated = data.trackedTabs.filter(id => id !== tabId);
    chrome.storage.local.set({ trackedTabs: updated });
  });
}
