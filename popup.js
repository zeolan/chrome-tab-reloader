const INTERVAL_MINUTES = 5; // Интервал перезагрузки (в минутах)

document.getElementById('addTabBtn').addEventListener('click', async () => {
  // Получаем текущую активную вкладку
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab) return;

  const tabIdStr = tab.id.toString();
  
  // 1. Создаем персональный будильник для этой вкладки
  await chrome.alarms.create(tabIdStr, { periodInMinutes: INTERVAL_MINUTES });

  // 2. Сохраняем ID вкладки в хранилище
  chrome.storage.local.get({ trackedTabs: [] }, (data) => {
    if (!data.trackedTabs.includes(tab.id)) {
      data.trackedTabs.push(tab.id);
      chrome.storage.local.set({ trackedTabs: data.trackedTabs }, renderList);
    }
  });
});

async function renderList() {
  const container = document.getElementById('tabsList');
  container.innerHTML = '';
  
  chrome.storage.local.get({ trackedTabs: [] }, async (data) => {
    for (const tabId of data.trackedTabs) {
      try {
        // Проверяем, существует ли еще вкладка
        const tab = await chrome.tabs.get(tabId);
        const alarm = await chrome.alarms.get(tabId.toString());
        
        if (!alarm) continue;

        // Вычисляем оставшееся время в секундах
        const timeLeftMs = alarm.scheduledTime - Date.now();
        const timeLeftSec = Math.max(0, Math.round(timeLeftMs / 1000));
        
        // Форматируем в Мин:Сек
        const mins = Math.floor(timeLeftSec / 60);
        const secs = timeLeftSec % 60;
        const timeStr = `${mins}:${secs.toString().padStart(2, '0')}`;

        // Отрезаем длинный заголовок для красоты
        const title = tab.title.substring(0, 20) + '...';

        const div = document.createElement('div');
        div.className = 'tab-item';
        div.innerHTML = `<span>${title}</span><span class="time">${timeStr}</span>`;
        container.appendChild(div);
      } catch (e) {
        // Если вкладка была закрыта, пока popup был закрыт
        chrome.alarms.clear(tabId.toString());
      }
    }
  });
}

// Обновляем таймеры каждую секунду, пока открыто всплывающее окно
setInterval(renderList, 1000);
renderList();
